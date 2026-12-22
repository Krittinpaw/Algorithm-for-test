#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    long long s;
    cin >> n >> s >> q;

    int l[10], r[10];
    long long ans[10];
    for (int j = 0; j < q; j++) {
        cin >> l[j] >> r[j];
        ans[j] = 2147483647LL;
    }

    long long a = s;
    for (int i = 1; i <= n; i++) {
        for (int j = 0; j < q; j++) {
            if (l[j] <= i && i <= r[j]) {
                ans[j] = min(ans[j], a);
            }
        }
        a = a * 48271 % 2147483647;
    }

    for (int j = 0; j < q; j++) {
        cout << ans[j] << "\n";
    }
}