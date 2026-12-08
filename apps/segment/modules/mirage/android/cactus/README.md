# Cactus engine

`libcactus.a` and `cactus.h` are the Cactus 4.2.2 android-arm64 release from
https://huggingface.co/Cactus-Compute/cactus/tree/main/releases/4.2.2/android-arm64
(engine revision 7a7cdaecce37d83bea9060a1b8be81daba02c00c).

The weights are not vendored. The app downloads `mirage.cact` from
https://huggingface.co/Cactus-Compute/mirage and checks its sha256
(4249a0f7515272ff76b9414bec17d7e7daf84b15b66c7fb4f17fce1e66f9f237).
