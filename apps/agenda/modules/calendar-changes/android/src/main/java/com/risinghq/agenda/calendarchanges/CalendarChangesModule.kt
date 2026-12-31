package com.risinghq.agenda.calendarchanges

import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.CalendarContract
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.TimeZone

/** An account that syncs reports many changes in a row, which are told as one. */
private const val SETTLE_MS = 500L

/**
 * Tells JavaScript that the phone's calendars changed. A change made while the
 * app is away waits for its return, so it wakes nothing in the background.
 * Everything here runs on the main thread.
 */
class CalendarChangesModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private val tell = Runnable { tellIfChanged() }
  private var observer: ContentObserver? = null
  private var inFront = true
  private var changed = false
  private var zone = TimeZone.getDefault().id

  override fun definition() = ModuleDefinition {
    Name("CalendarChanges")

    Events("onChange")

    // Android refuses an observer to an app that may not read the calendars.
    AsyncFunction("watch") {
      watch()
    }.runOnQueue(Queues.MAIN)

    OnActivityEntersForeground {
      inFront = true
      noticeZone()
      tellIfChanged()
    }

    OnActivityEntersBackground {
      inFront = false
    }

    OnDestroy {
      observer?.let { context.contentResolver.unregisterContentObserver(it) }
      main.removeCallbacks(tell)
    }
  }

  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun watch() {
    if (observer != null) return

    val created = object : ContentObserver(main) {
      override fun onChange(selfChange: Boolean) = notice()
    }
    context.contentResolver.registerContentObserver(CalendarContract.CONTENT_URI, true, created)
    observer = created
  }

  private fun notice() {
    if (changed) return

    changed = true
    main.postDelayed(tell, SETTLE_MS)
  }

  /** An all-day event starts at another moment in another time zone. */
  private fun noticeZone() {
    val current = TimeZone.getDefault().id
    if (current != zone) changed = true
    zone = current
  }

  private fun tellIfChanged() {
    if (!inFront || !changed) return

    changed = false
    sendEvent("onChange")
  }
}
