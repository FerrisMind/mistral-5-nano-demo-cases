#include <stdint.h>

static int wrap(int v, int n) {
    if (n <= 0) return 0;
    int r = v % n;
    return r < 0 ? r + n : r;
}

__attribute__((export_name("clamp_index")))
int clamp_index(int index, int count) {
    if (count <= 0) return 0;
    if (index < 0) return 0;
    if (index >= count) return count - 1;
    return index;
}

/* Step through visible cases. `matches` is a pointer into wasm linear memory:
   one byte per case, non-zero = visible in the current search/category filter. */
__attribute__((export_name("step_matching")))
int step_matching(int current, int count, int direction, int matches) {
    if (count <= 0) return 0;
    if (direction == 0) direction = 1;
    int dir = direction > 0 ? 1 : -1;
    const uint8_t *m = (const uint8_t *)(uintptr_t)(unsigned)matches;
    for (int step = 1; step <= count; ++step) {
        int i = wrap(current + dir * step, count);
        if (m[i]) return i;
    }
    return wrap(current, count);
}

__attribute__((export_name("visible_count")))
int visible_count(int count, int matches) {
    const uint8_t *m = (const uint8_t *)(uintptr_t)(unsigned)matches;
    int total = 0;
    for (int i = 0; i < count; ++i) if (m[i]) ++total;
    return total;
}
