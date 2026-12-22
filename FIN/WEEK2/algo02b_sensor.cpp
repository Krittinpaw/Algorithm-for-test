#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, s, q;
    cin >> n >> s >> q;

    vector<int> a(n + 1);
    a[1] = s;
    for (int i = 2; i <= n; i++) {
        a[i] = (int)((long long)a[i - 1] * 48271 % 2147483647);
    }

    for (int j = 0; j < q; j++) {
        int l, r;
        cin >> l >> r;
        int ans = a[l];
        for (int i = l + 1; i <= r; i++) {
            if (a[i] < ans) {
                ans = a[i];
            }
        }
        cout << ans << '\n';
    }

    return 0;
}