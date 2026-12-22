#include <iostream>
#include <algorithm>
using namespace std;

const int MAXN = 200005;
const int LOG = 18;

int up[LOG + 1][MAXN];
int depth[MAXN];

int lca(int u, int v) {
    if (depth[u] < depth[v]) swap(u, v);

    int diff = depth[u] - depth[v];
    for (int k = 0; k <= LOG; k++) {
        if (diff & (1 << k)) {
            u = up[k][u];
        }
    }

    if (u == v) return u;

    for (int k = LOG; k >= 0; k--) {
        if (up[k][u] != up[k][v]) {
            u = up[k][u];
            v = up[k][v];
        }
    }
    return up[0][u];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;

    up[0][1] = 1;
    depth[1] = 0;
    for (int i = 2; i <= n; i++) {
        cin >> up[0][i];
        depth[i] = depth[up[0][i]] + 1;
    }

    for (int k = 1; k <= LOG; k++) {
        for (int i = 1; i <= n; i++) {
            up[k][i] = up[k - 1][up[k - 1][i]];
        }
    }

    while (q--) {
        int u, v;
        cin >> u >> v;
        cout << lca(u, v) << "\n";
    }
}