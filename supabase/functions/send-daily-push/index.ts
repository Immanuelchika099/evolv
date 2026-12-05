import { createClient } from "npm:@supabase/supabase-js@2"
import webpush from "npm:web-push@3.6.7"

const cors = { "Access-Control-Allow-Origin": "*" }
const DELIVERY_WINDOW_MINUTES = 10

function alarmIsDue(clock, alarm) {
  const target = toMinutes(String(alarm.alarm_at || '').slice(11, 16), '08:00')
  const now = clock.hour * 60 + clock.minute
  let delta = now - target
  if (delta < 0) delta += 24 * 60
  if (delta < 0 || delta >= DELIVERY_WINDOW_MINUTES) return false
  if (alarm.repeat_type === 'daily') return true
  if (alarm.repeat_type === 'once') return String(alarm.alarm_at || '').slice(0, 10) === clock.date
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: alarm.timezone || 'Africa/Lagos', weekday: 'short' }).format(new Date())
  if (alarm.repeat_type === 'weekdays') return ['Mon','Tue','Wed','Thu','Fri'].includes(weekday)
  if (alarm.repeat_type === 'weekly') {
    const originalWeekday = new Intl.DateTimeFormat('en-US', { timeZone: alarm.timezone || 'Africa/Lagos', weekday: 'short' }).format(new Date(alarm.alarm_at))
    return weekday === originalWeekday
  }
  return false
}

const DEFAULTS = {
  morning: { title: () => "", body: "", defaultTime: "08:00", url: "/dashboard" },
  hydration: { title: () => "", body: "", defaultTime: "11:00", url: "/dashboard" },
  lunch: { title: () => "", body: "", defaultTime: "14:00", url: "/dashboard" },
  dinner: { title: () => "", body: "", defaultTime: "17:00", url: "/dashboard" },
  weekly_summary: { title: () => "", body: "", defaultTime: "18:00", url: "/dashboard" },
  reflection: { title: () => "", body: "", defaultTime: "20:00", url: "/dashboard" }
}

async function generatePersonalNotification(admin, userId, profile, date, slot) {
  const apiKey = Deno.env.get("GEMINI_API_KEY")
  if (!apiKey) {
    console.error("EVOLV AI notification skipped: GEMINI_API_KEY is not configured.")
    return null
  }

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const [goalsResult, milestonesResult, logsResult, reflectionResult, checkinsResult] = await Promise.all([
    admin.from("goals").select("id,title,description,status,progress,due_date,goal_type,next_action,created_at,updated_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(10),
    admin.from("goal_milestones").select("id,goal_id,title,sort_order,is_completed,created_at,completed_at").eq("user_id", userId).order("completed_at", { ascending: false }).limit(40),
    admin.from("metric_logs").select("logged_at,value,unit,note,metric_id").eq("user_id", userId).gte("logged_at", since).order("logged_at", { ascending: false }).limit(20),
    admin.from("daily_reflections").select("reflection_date,mood,day_feeling,note").eq("user_id", userId).gte("reflection_date", date.slice(0, 7) + "-01").order("reflection_date", { ascending: false }).limit(5),
    admin.from("goal_checkins").select("goal_id,checkin_date,note").eq("user_id", userId).order("checkin_date", { ascending: false }).limit(10)
  ])

  // Only coach from goals that still exist and are not completed/archived.
  // Deleted goals are absent from this query; orphaned milestones/check-ins are never used.
  const goals = (goalsResult.error ? [] : goalsResult.data || []).filter(goal => {
    const status = String(goal.status || "active").toLowerCase()
    return !["completed", "archived", "deleted", "cancelled", "canceled"].includes(status)
  })
  const activeGoalIds = new Set(goals.map(goal => goal.id))
  const goalMilestones = (milestonesResult.error ? [] : milestonesResult.data || [])
    .filter(step => activeGoalIds.has(step.goal_id))
  const allMilestones = goalMilestones.filter(step => !step.is_completed)
  const recentlyCompletedMilestones = goalMilestones
    .filter(step => step.is_completed && step.completed_at)
    .slice(0, 8)
  const context = {
    firstName: profile?.first_name || null,
    onboardingFocus: profile?.focus || null,
    onboardingGoal: profile?.first_goal || null,
    growthAreas: profile?.growth_areas || [],
    goals: goals.map(goal => ({
      ...goal,
      nextUnfinishedSteps: allMilestones.filter(step => step.goal_id === goal.id).slice(0, 4),
      recentlyCompletedSteps: recentlyCompletedMilestones.filter(step => step.goal_id === goal.id).slice(0, 3)
    })),
    recentlyCompletedMilestones,
    recentLogs: logsResult.error ? [] : logsResult.data || [],
    reflections: reflectionResult.error ? [] : reflectionResult.data || [],
    recentGoalCheckins: (checkinsResult.error ? [] : checkinsResult.data || [])
      .filter(checkin => activeGoalIds.has(checkin.goal_id)),
    date
  }
  if (!context.goals.length && !context.onboardingGoal && !context.onboardingFocus && !context.growthAreas.length && !context.recentLogs.length && !context.reflections.length && !context.recentGoalCheckins.length) return null
  // A data-aware fallback is used only when the AI provider fails. Rotate its angle
  // by local date + slot, and use real goal activity so fallback messages do not repeat.
  const fallbackNotification = (() => {
    const primaryGoal = context.goals[0]
    const goalTitle = String(primaryGoal?.title || "").trim()
    const nextAction = String(primaryGoal?.next_action || "").trim().replace(/\s+/g, " ").slice(0, 90)
    const nextMilestone = allMilestones.find(step => step.goal_id === primaryGoal?.id)
    const completedStep = recentlyCompletedMilestones.find(step => step.goal_id === primaryGoal?.id)
    const progress = Number.isFinite(Number(primaryGoal?.progress)) ? Math.max(0, Math.min(100, Number(primaryGoal.progress))) : null
    const dueDate = String(primaryGoal?.due_date || "").slice(0, 10)
    const daysUntilDue = dueDate ? Math.round((new Date(dueDate + "T12:00:00Z").getTime() - new Date(date + "T12:00:00Z").getTime()) / 86400000) : null
    const hasRecentActivity = context.recentLogs.length > 0 || context.recentGoalCheckins.length > 0
    const latestCheckin = context.recentGoalCheckins[0]
    const latestReflection = context.reflections[0]
    const seed = [date, slot, goalTitle, nextAction, nextMilestone?.title || "", progress ?? ""].join("|")
    let hash = 0
    for (let index = 0; index < seed.length; index += 1) hash = (hash * 31 + seed.charCodeAt(index)) | 0
    const variant = Math.abs(hash) % 4

    if (primaryGoal) {
      if (completedStep && variant === 0) {
        return { title: "notice your progress", body: "You recently completed “" + String(completedStep.title).slice(0, 65) + "”. What did that make easier?" }
      }
      if (nextMilestone && variant === 1) {
        return { title: "one step at a time", body: "Could “" + String(nextMilestone.title).slice(0, 65) + "” be the next useful piece to move forward?" }
      }
      if (nextAction && variant === 2) {
        return { title: "make it concrete", body: "If you get a small window today, consider this next step: " + nextAction.replace(/[.!?]+$/, "") + "." }
      }
      if (daysUntilDue !== null && daysUntilDue >= 0 && daysUntilDue <= 7) {
        return { title: "keep the timing in view", body: daysUntilDue === 0 ? "Your goal is due today. What is the most useful thing you can realistically finish?" : "Your goal is due in " + daysUntilDue + (daysUntilDue === 1 ? " day." : " days.") + " What would help you feel prepared?" }
      }
      if (progress !== null && variant === 3) {
        return { title: "check your direction", body: "You’ve marked this goal at " + Math.round(progress) + "% progress. What would a meaningful next bit of progress look like?" }
      }
      if (nextAction) {
        return { title: slot === "evening" ? "set up tomorrow" : "choose your next move", body: variant === 0 ? "What would make “" + nextAction.replace(/[.!?]+$/, "").slice(0, 65) + "” easier to begin?" : "When could you give your next step a little focused attention?" }
      }
      if (goalTitle) {
        return { title: variant % 2 ? "keep your goal close" : "find the next step", body: variant % 2 ? "What new idea or skill would help you move your current goal forward?" : "What is one small, specific action that could bring your main goal closer?" }
      }
    }

    if (latestCheckin && variant === 0) {
      return { title: "build on your check-in", body: "You checked in recently. What would help you keep that momentum in a way that feels realistic?" }
    }
    if (latestReflection && variant === 1) {
      return { title: "carry a lesson forward", body: "Looking back at your recent reflection, what is one thing you want to approach differently today?" }
    }
    if (hasRecentActivity) {
      const activityMessages = [
        { title: "choose what matters", body: "Looking at what you’ve been tracking, what deserves your attention next?" },
        { title: "make space for progress", body: "What is one useful thing you can move forward with the time you have today?" },
        { title: "check your priorities", body: "Does your next step still match what matters most to you right now?" },
        { title: "keep it manageable", body: "What would make today feel like steady progress rather than a packed day?" }
      ]
      return activityMessages[variant]
    }
    if (slot === "evening") {
      return [
        { title: "close the day gently", body: "What is one thing from today worth carrying into tomorrow?" },
        { title: "make tomorrow easier", body: "Is there one small choice you can make tonight to give tomorrow a calmer start?" },
        { title: "take stock", body: "What took more energy than expected today, and what can wait until later?" },
        { title: "leave room to reset", body: "What would help you begin tomorrow with a little more clarity?" }
      ][variant]
    }
    if (slot === "afternoon" || slot === "late afternoon") {
      return [
        { title: "a midday reset", body: "What still matters most for the rest of today?" },
        { title: "revisit your focus", body: "Is your attention going where you intended, or is one adjustment needed?" },
        { title: "pick one thing", body: "What is one useful task you can realistically finish before the day ends?" },
        { title: "make room for what matters", body: "What deserves your attention next, and what can wait?" }
      ][variant]
    }
    return [
      { title: "start with intention", body: "What would you like to make meaningful progress on today?" },
      { title: "choose a direction", body: "What is one thing worth giving your attention to first today?" },
      { title: "begin where you are", body: "What is a small, realistic step that would make today feel worthwhile?" },
      { title: "set your own pace", body: "What deserves a little more attention in your life this week?" }
    ][variant]
  })()

  const prompt = [
    "Write one thoughtful, highly personal push notification for a calm AI-powered productivity and personal-growth app. It should feel like a perceptive coach who remembers what this person is working towards.",
    "This is the user's " + slot + " notification. Let the time of day guide the angle, but choose the most relevant active goal when one exists.",
    "PRIORITISE GOAL RELEVANCE. Read each active goal's title, description, goal_type, next_action, due date, progress and milestones. Understand the real-world domain behind it, then make the notification genuinely relevant to that domain. Do not default to generic productivity language.",
    "Use the goal's actual subject when helpful. A goal about entering politics could lead to a thoughtful nudge about understanding public policy, local government, civic institutions, community needs, public speaking, or building a record of service. Choose only a relevant angle; do not assume the user's party, ideology, political views, country, connections or experience unless the records say so. Other goal domains should receive equally domain-specific insight.",
    "A saved goal is context, not copy to paste. Understand the ambition behind its title and express it in natural, concise language. Do not mechanically repeat the full goal title or insert a long title into a sentence. Prefer a meaningful short reference such as 'getting to the UNGA', 'building your startup', or 'developing your engineering skills' when supported by the goal details. Preserve important proper nouns and the user's intended meaning. Connect the message to a useful question, perspective, timely opportunity, relevant skill, or next action. Use next_action and unfinished milestones to make the message concrete when available. If a milestone was recently completed, acknowledge that exact progress naturally.",
    "Use saved data as evidence, not as a script. You MAY naturally mention or paraphrase a goal or milestone when it makes the message more personal. Never invent actions, progress, feelings, achievements, deadlines or life circumstances.",
    "Choose a useful angle supported by the records: a relevant idea to explore, a skill to develop, a grounded question, a next step, a milestone acknowledgement, a deadline-aware nudge, or a reflection on a recorded check-in. Sometimes make an observation instead of asking a question.",
    "Only describe something as completed, attempted, felt, delayed or consistent when supplied records explicitly support it. Never pretend to know what the user did offline. Ignore completed, archived, deleted or cancelled goals as active goals, and ignore orphaned milestones/check-ins.",
    "If there are several active goals, select the one with the strongest timely signal (due date, unfinished milestone, recent check-in, or clear next action). Do not cram several goals into one notification.",
    "Voice: quietly observant, warm, intelligent, specific, conversational and understated. It may be gently challenging, but never guilt-inducing, preachy, corporate, artificially inspirational or urgent. Do not imitate or quote another app.",
    "Return JSON only with string keys title and body. Title: natural, lowercase, 2-5 words. Body: one concise conversational sentence, 9-22 words, maximum 140 characters. Do not repeat the title in the body. Never use the full saved goal heading verbatim as a sentence fragment; paraphrase it naturally.",
    "No app name, brand footer, emoji, generic water/meal reminders, paragraphs or 'From EVOLV'. The notification must make sense on its own.",
    "If there is meaningful goal context, use it. Return empty title and body only when there is genuinely no useful personal context.",
    "User data: " + JSON.stringify(context)
  ].join("\n")

  try {
    let result = null
    const models = ["gemini-3.8-flash"]

    for (const model of models) {
      try {
        const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, responseMimeType: "application/json", maxOutputTokens: 160 }
          }),
          signal: AbortSignal.timeout(7000)
        })
        if (!response.ok) {
          const detail = (await response.text()).slice(0, 300)
          console.error("EVOLV AI notification model failed:", model, response.status, detail)
          continue
        }
        result = await response.json()
        break
      } catch (modelError) {
        console.error("EVOLV AI notification model error:", model, String(modelError?.message || modelError))
      }
    }

    if (!result) return fallbackNotification
    const raw = result?.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("").trim()
    if (!raw) return fallbackNotification
    const parsed = JSON.parse(raw)
    const titleRaw = String(parsed.title || "").replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, 42)
    const title = titleRaw.toLocaleLowerCase()
    const body = String(parsed.body || "").replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim()
    if (!title || !body || body.length > 140 || body.split(/\s+/).length > 22) return fallbackNotification
    return { title, body }
  } catch (error) {
    console.error("EVOLV AI notification error:", String(error?.message || error))
    return fallbackNotification
  }
}

function localClock(timezone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date())
  const get = (type) => parts.find((part) => part.type === type)?.value || ""
  return { date: get("year") + "-" + get("month") + "-" + get("day"), hour: Number(get("hour")), minute: Number(get("minute")) }
}

function toMinutes(value, fallback) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value || "")
  if (!match) return toMinutes(fallback)
  return Number(match[1]) * 60 + Number(match[2])
}

function inQuietHours(clock, preferences) {
  if (!preferences.quietHours) return false
  const now = clock.hour * 60 + clock.minute
  const start = toMinutes(preferences.quietStart, "23:00")
  const end = toMinutes(preferences.quietEnd, "07:00")
  if (start === end) return false
  return start < end ? now >= start && now < end : now >= start || now < end
}

function isDue(clock, target) {
  const now = clock.hour * 60 + clock.minute
  const scheduled = toMinutes(target, "08:00")
  let delta = now - scheduled
  if (delta < 0) delta += 24 * 60
  return delta >= 0 && delta < DELIVERY_WINDOW_MINUTES
}

function minutesBefore(time, leadMinutes = 10) {
  const total = (toMinutes(time, "08:00") - leadMinutes + 1440) % 1440
  return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0")
}

Deno.serve(async (req) => {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  )

  const cronSecret = req.headers.get("x-evolv-cron-secret")
  const { data: cronAuthorized, error: cronAuthError } = await admin.rpc("validate_evolv_cron_secret", { p_secret: cronSecret })
  if (cronAuthError || cronAuthorized !== true) {
    return new Response("Unauthorized", { status: 401, headers: cors })
  }

  const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY")
  const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY")
  const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:hello@evolv.app"
  if (!vapidPublic || !vapidPrivate) {
    return Response.json({ error: "VAPID keys are not configured." }, { status: 500, headers: cors })
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate)

  const { data: rows, error } = await admin
    .from("push_subscriptions")
    .select("id,user_id,subscription,timezone,preferences,last_sent,reflection_time")
    .eq("enabled", true)

  if (error) {
    return Response.json({ error: error.message }, { status: 500, headers: cors })
  }

  const { data: alarms, error: alarmsError } = await admin
    .from("alarms")
    .select("id,user_id,title,note,alarm_at,repeat_type,enabled,timezone,last_fired_at")
    .eq("enabled", true)
    .eq("platform", "web")

  if (alarmsError) console.error("EVOLV alarm query failed", alarmsError.message)

  const userIds = [...new Set([
    ...(rows || []).map(row => row.user_id),
    ...(alarms || []).map(alarm => alarm.user_id)
  ].filter(Boolean))]

  const [{ data: profiles }] = await Promise.all([
    userIds.length
      ? admin.from("profiles").select("id,first_name,focus,first_goal,growth_areas").in("id", userIds)
      : Promise.resolve({ data: [] })
  ])

  const names = Object.fromEntries((profiles || []).map(profile => [
    profile.id,
    profile.first_name?.trim() || "there"
  ]))

  let sent = 0
  let skippedDuplicate = 0
  let removed = 0
  let routineChecked = 0
  let routineSent = 0
  let routineFailed = 0
  let routineMainChecked = 0
  let routineMainSent = 0
  let routineMainFailed = 0
  const now = new Date()

  // A user can have several active devices (e.g. iPhone Home Screen + another browser).
  // Claim each reminder once per user, but deliver it to every active endpoint for that user.
  async function sendToAllDevices(userId, payload, kind) {
    let delivered = 0
    const targets = (rows || []).filter(target => target.user_id === userId)
    for (const target of targets) {
      try {
        await webpush.sendNotification(target.subscription, JSON.stringify(payload))
        delivered += 1
        sent += 1
      } catch (deviceError) {
        const status = deviceError?.statusCode
        console.error("EVOLV push failed for device", JSON.stringify({
          subscriptionId: target.id,
          kind,
          status,
          error: String(deviceError?.message || deviceError)
        }))
        if (status === 404 || status === 410) {
          await admin.from("push_subscriptions").delete().eq("id", target.id)
          removed += 1
        }
      }
    }
    return delivered
  }

  for (const row of rows || []) {
    const clock = localClock(row.timezone || "Africa/Lagos")
    const preferences = { ...row.preferences }

    if (row.reflection_time) preferences.reflectionTime = row.reflection_time

    const lastSent = row.last_sent || {}

    if (inQuietHours(clock, preferences)) continue

    const routineReminders = Array.isArray(preferences.routineReminders) ? preferences.routineReminders : []
    for (const reminder of routineReminders) {
      if (!reminder || reminder.enabled === false || !reminder.id || !reminder.time) continue

      // Routine days govern the scheduled activity itself, not just its advance alert.
      const scheduledDays = Array.isArray(reminder.days)
        ? reminder.days
        : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      const todayWeekday = new Intl.DateTimeFormat("en-US", {
        timeZone: row.timezone || "Africa/Lagos",
        weekday: "short"
      }).format(new Date())
      if (!scheduledDays.includes(todayWeekday)) continue

      const routineId = String(reminder.id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32)
      const kind = "routine_" + routineId
      const label = String(reminder.label || "Your next routine").slice(0, 80)
      const leadMinutes = Math.min(720, Math.max(0, Number(preferences.routineReminderLeadMinutes ?? reminder.leadMinutes ?? 10)))

      // Send the advance heads-up before the scheduled time.
      // A zero-minute lead is handled by the main notification below.
      const target = minutesBefore(String(reminder.time), leadMinutes)
      if (leadMinutes > 0 && !inQuietHours(clock, preferences) && isDue(clock, target)) {
        const { error: claimError } = await admin.from("notification_delivery_log").insert({
          user_id: row.user_id, delivery_date: clock.date, kind
        })
        if (claimError) {
          if (claimError.code === "23505") skippedDuplicate += 1
          else console.error("EVOLV routine reminder claim failed", claimError.message)
        } else {
          routineChecked += 1
          const payload = {
            title: label + " in " + leadMinutes + (leadMinutes === 1 ? " minute" : " minutes"),
            body: "A gentle heads-up from EVOLV. Get ready when you can.",
            icon: "/evolv-mark.svg", badge: "/evolv-mark.svg",
            tag: "evolv-" + kind, url: "/dashboard",
            data: { reminder: kind, routineId: reminder.id },
            actions: [{ action: "open", title: "Open EVOLV" }]
          }
          try {
            const deliveredToDevices = await sendToAllDevices(row.user_id, payload, kind)
            if (!deliveredToDevices) throw new Error("No active device accepted the routine reminder.")
            routineSent += deliveredToDevices
            const { error: historyError } = await admin.from("notification_delivery_log")
              .update({ title: payload.title, body: payload.body })
              .eq("user_id", row.user_id).eq("delivery_date", clock.date).eq("kind", kind)
            if (historyError) console.error("EVOLV routine notification history update failed", historyError.message)
            lastSent[kind] = clock.date
          } catch (pushError) {
            routineFailed += 1
            console.error("EVOLV routine push failed for all devices", JSON.stringify({
              userId: row.user_id, kind, error: String(pushError?.message || pushError)
            }))
            await admin.from("notification_delivery_log").delete()
              .eq("user_id", row.user_id).eq("delivery_date", clock.date).eq("kind", kind)
          }
        }
      }

      // Send the actual routine notification at its scheduled time.
      const mainKind = "routine_main_" + routineId
      if (!isDue(clock, String(reminder.time))) continue
      const { error: mainClaimError } = await admin.from("notification_delivery_log").insert({
        user_id: row.user_id, delivery_date: clock.date, kind: mainKind
      })
      if (mainClaimError) {
        if (mainClaimError.code === "23505") skippedDuplicate += 1
        else console.error("EVOLV scheduled routine claim failed", mainClaimError.message)
        continue
      }

      routineMainChecked += 1
      const mainPayload = {
        title: "It’s time for " + label.toLowerCase(),
        body: "Your planned routine starts now.",
        icon: "/evolv-mark.svg", badge: "/evolv-mark.svg",
        tag: "evolv-" + mainKind, url: "/dashboard",
        data: { reminder: mainKind, routineId: reminder.id, scheduledRoutine: true },
        actions: [{ action: "open", title: "Open EVOLV" }]
      }
      try {
        const deliveredToDevices = await sendToAllDevices(row.user_id, mainPayload, mainKind)
        if (!deliveredToDevices) throw new Error("No active device accepted the scheduled routine notification.")
        routineMainSent += deliveredToDevices
        const { error: historyError } = await admin.from("notification_delivery_log")
          .update({ title: mainPayload.title, body: mainPayload.body })
          .eq("user_id", row.user_id).eq("delivery_date", clock.date).eq("kind", mainKind)
        if (historyError) console.error("EVOLV scheduled routine history update failed", historyError.message)
        lastSent[mainKind] = clock.date
      } catch (pushError) {
        routineMainFailed += 1
        console.error("EVOLV scheduled routine push failed for all devices", JSON.stringify({
          userId: row.user_id, kind: mainKind, error: String(pushError?.message || pushError)
        }))
        await admin.from("notification_delivery_log").delete()
          .eq("user_id", row.user_id).eq("delivery_date", clock.date).eq("kind", mainKind)
      }
    }

    for (const [kind, message] of Object.entries(DEFAULTS)) {
      const frequency = Math.max(1, Math.min(6, Number(preferences.aiNotificationFrequency) || 1))
      const enabledForFrequency = {
        morning: true,
        lunch: frequency >= 2,
        reflection: frequency >= 3,
        hydration: frequency >= 4,
        dinner: frequency >= 5,
        weekly_summary: frequency >= 6
      }[kind]
      if (!enabledForFrequency) continue

      const timeKey = kind === "lunch" ? "aiAfternoonTime" : kind === "reflection" ? "reflectionTime" : kind === "morning" ? "morningTime" : null
      const target = (timeKey && preferences[timeKey]) || message.defaultTime
      if (!isDue(clock, target)) continue

      const { error: claimError } = await admin
        .from("notification_delivery_log")
        .insert({
          user_id: row.user_id,
          delivery_date: clock.date,
          kind
        })

      if (claimError) {
        if (claimError.code === "23505") {
          skippedDuplicate += 1
          continue
        }

        console.error("EVOLV delivery claim failed", JSON.stringify({
          subscriptionId: row.id,
          kind,
          error: claimError.message
        }))
        continue
      }

      // Do not suppress the scheduled evening AI notification when a reflection
      // already exists. The evening nudge can still help the user review or plan ahead.

      let notification = { title: message.title(names[row.user_id] || "there"), body: message.body }
      if (["morning", "hydration", "lunch", "dinner", "weekly_summary", "reflection"].includes(kind)) {
        const slot = kind === "morning" ? "morning" : kind === "reflection" ? "evening" : kind === "lunch" ? "afternoon" : kind === "hydration" ? "late morning" : kind === "dinner" ? "late afternoon" : "early evening"
        const generated = await generatePersonalNotification(admin, row.user_id, (profiles || []).find(profile => profile.id === row.user_id), clock.date, slot)
        if (!generated) {
          await admin.from("notification_delivery_log").delete()
            .eq("user_id", row.user_id).eq("delivery_date", clock.date).eq("kind", kind)
          continue
        }
        notification = generated
      }

      const payload = {
        title: notification.title,
        body: notification.body,
        icon: "/evolv-mark.svg",
        badge: "/evolv-mark.svg",
        tag: "evolv-" + kind,
        url: message.url,
        data: { reminder: kind },
        actions: [{ action: "open", title: "Open EVOLV" }]
      }

      try {
        const deliveredToDevices = await sendToAllDevices(row.user_id, payload, kind)
        if (!deliveredToDevices) throw new Error("No active device accepted the push.")
        const { error: historyError } = await admin.from("notification_delivery_log")
          .update({ title: notification.title, body: notification.body })
          .eq("user_id", row.user_id).eq("delivery_date", clock.date).eq("kind", kind)
        if (historyError) console.error("EVOLV notification history update failed", historyError.message)
        lastSent[kind] = clock.date
      } catch (pushError) {
        console.error("EVOLV push failed for all devices", JSON.stringify({
          userId: row.user_id,
          kind,
          error: String(pushError?.message || pushError)
        }))
        // Retry on the next scheduler tick if none of the user's devices accepted it.
        await admin.from("notification_delivery_log").delete()
          .eq("user_id", row.user_id).eq("delivery_date", clock.date).eq("kind", kind)
      }
    }



    await admin
      .from("push_subscriptions")
      .update({
        last_sent: lastSent,
        updated_at: now.toISOString()
      })
      .eq("id", row.id)
  }


  let alarmsSent = 0
  let alarmsSkipped = 0

  for (const alarm of alarms || []) {
    const clock = localClock(alarm.timezone || "Africa/Lagos")
    if (!alarmIsDue(clock, alarm)) continue

    const lastFiredDate = alarm.last_fired_at
      ? localClock(alarm.timezone || "Africa/Lagos").date
      : null

    if (alarm.last_fired_at) {
      const firedParts = new Intl.DateTimeFormat("en-GB", {
        timeZone: alarm.timezone || "Africa/Lagos",
        year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date(alarm.last_fired_at))
      const get = (type) => firedParts.find(part => part.type === type)?.value || ""
      const firedDate = get("year") + "-" + get("month") + "-" + get("day")
      if (firedDate === clock.date) {
        alarmsSkipped += 1
        continue
      }
    }

    const subscriptions = (rows || []).filter(row => row.user_id === alarm.user_id)
    if (!subscriptions.length) continue

    const payload = {
      title: alarm.title || "Evolv alarm",
      body: alarm.note || "Your Evolv alarm is ready.",
      icon: "/evolv-mark.svg",
      badge: "/evolv-mark.svg",
      tag: "evolv-alarm-" + alarm.id,
      renotify: true,
      requireInteraction: true,
      url: "/dashboard",
      data: { alarmId: alarm.id, kind: "alarm" }
    }

    let delivered = false

    for (const subscription of subscriptions) {
      try {
        await webpush.sendNotification(subscription.subscription, JSON.stringify(payload))
        delivered = true
        alarmsSent += 1
      } catch (pushError) {
        const status = pushError?.statusCode
        console.error("EVOLV alarm push failed", JSON.stringify({
          alarmId: alarm.id,
          subscriptionId: subscription.id,
          status,
          error: String(pushError?.message || pushError)
        }))
        if (status === 404 || status === 410) {
          await admin.from("push_subscriptions").delete().eq("id", subscription.id)
          removed += 1
        }
      }
    }

    if (delivered) {
      await admin
        .from("alarms")
        .update({
          last_fired_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...(alarm.repeat_type === "once" ? { enabled: false } : {})
        })
        .eq("id", alarm.id)
        .eq("enabled", true)
    }
  }

  return Response.json({
    ok: true,
    checked: rows?.length || 0,
    sent,
    skippedDuplicate,
    routineChecked,
    routineSent,
    routineFailed,
    routineMainChecked,
    routineMainSent,
    routineMainFailed,
    alarmsChecked: alarms?.length || 0,
    alarmsSent,
    alarmsSkipped,
    removed
  }, { headers: cors })
})