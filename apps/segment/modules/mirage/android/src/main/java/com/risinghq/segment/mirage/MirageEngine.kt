package com.risinghq.segment.mirage

import java.io.File
import java.security.MessageDigest

/** JNI bridge to the Cactus C API. The native side serializes calls. */
internal object MirageEngine {
  init {
    System.loadLibrary("segmentmirage")
  }

  /** Returns "" on success or "error:<message>". */
  external fun load(weights: ByteArray): String

  /** Returns the engine's JSON, or "error:<message>". */
  external fun describe(rgb: ByteArray, width: Int, height: Int, options: String): String

  /** Refuses weights whose sha256 differs, so a truncated download never reaches the engine. */
  fun loadFile(path: String, sha256: String): String {
    val bytes = File(path).readBytes()
    val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
    val actual = digest.joinToString("") { "%02x".format(it) }

    if (actual != sha256) {
      return "error:weights sha256 is $actual, expected $sha256"
    }

    return load(bytes)
  }
}
