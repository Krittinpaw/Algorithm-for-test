#include <cstdio>
#include <algorithm>

using namespace std;

const int MAXN = 200005;
const int LOG = 18;

int up[MAXN][LOG];
int depth[MAXN];

int lca(int u, int v) {
    if (depth[u] < depth[v]) {
        swap(u, v);
    }

    int diff = depth[u] - depth[v];
    for (int j = 0; j < LOG; j++) {
        if ((diff >> j) & 1) {
            u = up[u][j];
        }
    }

    if (u == v) {
        return u;
    }

    for (int j = LOG - 1; j >= 0; j--) {
        if (up[u][j] != up[v][j]) {
            u = up[u][j];
            v = up[v][j];
        }
    }

    return up[u][0];
}

int main() {
    int n, q;
    scanf("%d %d", &n, &q);

    depth[1] = 0;
    for (int j = 0; j < LOG; j++) {
        up[1][j] = 1;
    }

    for (int i = 2; i <= n; i++) {
        int p;
        scanf("%d", &p);
        depth[i] = depth[p] + 1;
        up[i][0] = p;
        for (int j = 1; j < LOG; j++) {
            up[i][j] = up[up[i][j - 1]][j - 1];
        }
    }

    for (int i = 0; i < q; i++) {
        int u, v;
        scanf("%d %d", &u, &v);
        printf("%d\n", lca(u, v));
    }

    return 0;
}