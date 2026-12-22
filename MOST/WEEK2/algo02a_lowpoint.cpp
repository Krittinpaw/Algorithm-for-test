#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);

    int N, Q;
    cin >> N >> Q;

    vector<int> h(N);

    for (int i = 0; i < N; i++) {
        cin >> h[i];
    }

    int K = 1;
    while ((1 << K) <= N) {
        K++;
    }

    vector<vector<int>> st(K, vector<int>(N));

    for (int i = 0; i < N; i++) {
        st[0][i] = h[i];
    }

    for (int k = 1; k < K; k++) {
        for (int i = 0; i + (1 << k) <= N; i++) {
            st[k][i] = min(st[k-1][i],
                           st[k-1][i + (1 << (k-1))]);
        }
    }

    while (Q--) {
        int l, r;
        cin >> l >> r;

        l--;
        r--;

        int k = 0;
        int len = r - l + 1;

        while ((1 << (k + 1)) <= len) {
            k++;
        }

        int ans = min(st[k][l],
                      st[k][r - (1 << k) + 1]);

        cout << ans << '\n';
    }

    return 0;
}