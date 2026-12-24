// Offline renderer for the two Hisabo hero loops. Pipe BGRA frames to ffmpeg.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <dispatch/dispatch.h>
#include <vector>

using namespace std;
int W, H;
vector<unsigned> frame;
#include "art.h"

int main(int argc, char** argv) {
  if (argc != 3 || (strcmp(argv[1], "flow") && strcmp(argv[1], "build"))) {
    fprintf(stderr, "Expected flow or build followed by the frame width.\n");
    return 1;
  }
  W = atoi(argv[2]);
  if (W != 1280 && W != 1920 && W != 2560 && W != 3840) return 1;
  H = W * 9 / 16;
  frame.resize(W * H);

  constexpr int frames = 7 * 60;
  for (int i = 0; i < frames; ++i) {
    // Exclude the duplicate endpoint so the loop has no pause.
    paint(strcmp(argv[1], "build") == 0, double(i) / frames);
    if (fwrite(frame.data(), sizeof(unsigned), frame.size(), stdout) != frame.size()) return 2;
  }
}
