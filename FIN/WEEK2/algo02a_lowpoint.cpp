#include <cstdio>
#include <vector>
#include <algorithm>

using namespace std;

int main() {
    int n, q;
    scanf("%d %d", &n, &q);

    vector<int> lg(n + 1, 0);
    for (int i = 2; i <= n; i++) {
        lg[i] = lg[i / 2] + 1;
    }

    int maxLog = lg[n] + 1;
    vector<vector<int>> st(maxLog, vector<int>(n + 1));

    for (int i = 1; i <= n; i++) {
        scanf("%d", &st[0][i]);
    }

    for (int j = 1; j < maxLog; j++) {
        int step = 1 << (j - 1);
        int len = 1 << j;
        for (int i = 1; i + len - 1 <= n; i++) {
            st[j][i] = min(st[j - 1][i], st[j - 1][i + step]);
        }
    }

    for (int i = 0; i < q; i++) {
        int l, r;
        scanf("%d %d", &l, &r);
        int k = lg[r - l + 1];
        int ans = min(st[k][l], st[k][r - (1 << k) + 1]);
        printf("%d\n", ans);
    }

    return 0;
}