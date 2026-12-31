package com.risinghq.agenda.restingframes

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Choreographer
import com.facebook.react.internal.ChoreographerProvider

/** How long every frame is still given after something last happened. */
private const val AWAKE_MS = 1000L

/** The wait between frames at rest. A timer of JavaScript can be late by this much, and nothing else. */
private const val REST_MS = 200L

/**
 * The clock React Native takes its frames from. React Native asks for the next
 * frame on every frame, even with nothing to do. This clock gives it each one
 * while the app is awake, and a few a second once it rests.
 *
 * React Native asks for one callback at a time, and from any thread.
 */
internal class RestingClock(private val beforeRest: () -> Unit) : ChoreographerProvider.Choreographer {
  private val frames = Choreographer.getInstance()
  private val main = Handler(Looper.getMainLooper())
  private val lock = Any()
  private val release = Runnable { giveFrame() }

  private var awakeUntil = Long.MAX_VALUE
  private var waiting: Choreographer.FrameCallback? = null

  /** Gives every frame for a while, starting with the one that waits. */
  fun wake(): Unit = synchronized(lock) {
    awakeUntil = SystemClock.uptimeMillis() + AWAKE_MS
    if (waiting != null) giveFrame()
  }

  override fun postFrameCallback(callback: Choreographer.FrameCallback) {
    if (Looper.myLooper() == Looper.getMainLooper() && isResting()) beforeRest()

    synchronized(lock) {
      if (isResting()) {
        waiting = callback
        main.postDelayed(release, REST_MS)
      } else {
        frames.postFrameCallback(callback)
      }
    }
  }

  override fun removeFrameCallback(callback: Choreographer.FrameCallback): Unit = synchronized(lock) {
    waiting = null
    main.removeCallbacks(release)
    frames.removeFrameCallback(callback)
  }

  private fun isResting(): Boolean = synchronized(lock) { SystemClock.uptimeMillis() > awakeUntil }

  private fun giveFrame(): Unit = synchronized(lock) {
    main.removeCallbacks(release)
    waiting?.let(frames::postFrameCallback)
    waiting = null
  }
}
