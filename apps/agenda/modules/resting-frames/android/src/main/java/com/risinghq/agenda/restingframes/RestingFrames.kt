package com.risinghq.agenda.restingframes

import android.os.Build
import android.view.View
import android.view.ViewTreeObserver
import android.view.inspector.WindowInspector
import androidx.annotation.RequiresApi
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.UIManager
import com.facebook.react.bridge.UIManagerListener
import com.facebook.react.common.annotations.UnstableReactNativeAPI
import com.facebook.react.internal.ChoreographerProvider
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.common.UIManagerType
import java.util.Collections
import java.util.WeakHashMap

/**
 * Lets React Native rest while nothing happens. Three things wake it: an event
 * such as a touch, a change React commits, and anything drawn in any window of
 * the app, which every animation does.
 */
@OptIn(UnstableReactNativeAPI::class)
@RequiresApi(Build.VERSION_CODES.Q)
internal object RestingFrames : ChoreographerProvider {
  private val clock by lazy { RestingClock(beforeRest = ::watchWindows) }
  private val watched = Collections.newSetFromMap(WeakHashMap<View, Boolean>())
  private val onDraw = ViewTreeObserver.OnDrawListener { clock.wake() }

  override fun getChoreographer(): ChoreographerProvider.Choreographer = clock

  /** Starts to rest. Until this is called the clock gives every frame. */
  fun follow(context: ReactContext) {
    val manager = UIManagerHelper.getUIManager(context, UIManagerType.FABRIC) ?: return

    manager.addUIManagerEventListener(onCommit)
    manager.eventDispatcher.addListener { clock.wake() }
    clock.wake()
  }

  /** A sheet opens in a window of its own, so new ones are looked for before each rest. */
  private fun watchWindows() {
    for (window in WindowInspector.getGlobalWindowViews()) {
      if (window.isAttachedToWindow && watched.add(window)) {
        window.viewTreeObserver.addOnDrawListener(onDraw)
      }
    }
  }

  private val onCommit = object : UIManagerListener {
    override fun didScheduleMountItems(uiManager: UIManager) = clock.wake()

    override fun willDispatchViewUpdates(uiManager: UIManager) = Unit
    override fun willMountItems(uiManager: UIManager) = Unit
    override fun didMountItems(uiManager: UIManager) = Unit
    override fun didDispatchMountItems(uiManager: UIManager) = Unit
  }
}
