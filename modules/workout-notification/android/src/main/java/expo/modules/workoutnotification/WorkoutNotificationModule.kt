package expo.modules.workoutnotification

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val CHANNEL_ID = "active-workout"
private const val NOTIFICATION_ID = 4201
private const val ACCENT = 0xFFFF6A1F.toInt()

/**
 * Ongoing notification for the running workout. Android's own chronometer counts from the start time, so the app
 * never wakes up to tick it. "Finalizar" and "Abrir" open the session deep link; the app asks for confirmation.
 */
class WorkoutNotificationModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React context is not available" }

  override fun definition() = ModuleDefinition {
    Name("WorkoutNotification")

    Function("show") { sessionId: Int, title: String, body: String, startedAtMs: Double ->
      show(sessionId, title, body, startedAtMs.toLong())
    }

    Function("hide") {
      NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    }
  }

  private fun show(sessionId: Int, title: String, body: String, startedAtMs: Long) {
    val manager = NotificationManagerCompat.from(context)
    // Without POST_NOTIFICATIONS (Android 13+) notify() would be dropped; the app keeps working without it.
    if (!manager.areNotificationsEnabled()) return
    ensureChannel()

    val open = deepLink(sessionId, "heavy://train/session/$sessionId", requestCode = 0)
    val finish = deepLink(sessionId, "heavy://train/session/$sessionId?finish=1", requestCode = 1)

    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_workout)
      .setColor(ACCENT)
      .setContentTitle(title)
      .setContentText(body)
      .setSubText("Entreno en curso")
      .setWhen(startedAtMs)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setContentIntent(open)
      .addAction(0, "Finalizar", finish)
      .addAction(0, "Abrir", open)
      .build()

    try {
      manager.notify(NOTIFICATION_ID, notification)
    } catch (_: SecurityException) {
      // Permission revoked between the check and notify(): nothing to show.
    }
  }

  private fun deepLink(sessionId: Int, url: String, requestCode: Int): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
      setPackage(context.packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    return PendingIntent.getActivity(
      context,
      sessionId * 10 + requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun ensureChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val system = context.getSystemService(NotificationManager::class.java) ?: return
    if (system.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(CHANNEL_ID, "Entreno en curso", NotificationManager.IMPORTANCE_LOW).apply {
      description = "Tiempo del entreno activo y botón para finalizarlo"
      setShowBadge(false)
    }
    system.createNotificationChannel(channel)
  }
}
