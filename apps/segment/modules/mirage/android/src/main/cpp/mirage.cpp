#include <jni.h>

#include <mutex>
#include <string>
#include <vector>

#ifdef HAVE_CACTUS
#include "cactus.h"
#endif

namespace {

// Cactus may keep pointing into the weights after cactus_load, so they live here.
std::vector<unsigned char> g_weights;
std::mutex g_lock;

#ifndef HAVE_CACTUS
const char* kUnavailable = "Mirage needs an arm64-v8a device";
#endif

jstring fail(JNIEnv* env, const std::string& message) {
  return env->NewStringUTF((std::string("error:") + message).c_str());
}

}  // namespace

extern "C" JNIEXPORT jstring JNICALL
Java_com_risinghq_segment_mirage_MirageEngine_load(JNIEnv* env, jobject, jbyteArray weights) {
  std::lock_guard<std::mutex> guard(g_lock);

#ifdef HAVE_CACTUS
  jsize size = env->GetArrayLength(weights);
  g_weights.assign(size, 0);
  env->GetByteArrayRegion(weights, 0, size, reinterpret_cast<jbyte*>(g_weights.data()));

  if (cactus_load(g_weights.data(), g_weights.size()) < 0) {
    return fail(env, cactus_last_error());
  }

  return env->NewStringUTF("");
#else
  return fail(env, kUnavailable);
#endif
}

extern "C" JNIEXPORT jstring JNICALL
Java_com_risinghq_segment_mirage_MirageEngine_describe(JNIEnv* env, jobject, jbyteArray rgb,
                                                       jint width, jint height, jstring options) {
  std::lock_guard<std::mutex> guard(g_lock);

#ifdef HAVE_CACTUS
  jsize size = env->GetArrayLength(rgb);
  if (size < width * height * 3) {
    return fail(env, "frame is smaller than width * height * 3");
  }

  std::vector<unsigned char> pixels(size);
  env->GetByteArrayRegion(rgb, 0, size, reinterpret_cast<jbyte*>(pixels.data()));

  const char* json = env->GetStringUTFChars(options, nullptr);
  std::vector<char> out(16 * 1024 * 1024);
  int code = cactus_describe(pixels.data(), width, height, json, nullptr, nullptr, out.data(),
                             static_cast<int>(out.size()));
  env->ReleaseStringUTFChars(options, json);

  if (code < 0) {
    return fail(env, cactus_last_error());
  }

  return env->NewStringUTF(out.data());
#else
  return fail(env, kUnavailable);
#endif
}
