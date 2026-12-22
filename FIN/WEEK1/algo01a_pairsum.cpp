#include <iostream>
#include <map>

using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;

    map<long long, long long> seen;
    long long ans = 0;

    for (int i = 0; i < n; i++) {
        long long price;
        cin >> price;

        long long need = k - price;
        if (seen.count(need) > 0) {
            ans += seen[need];
        }

        seen[price]++;
    }

    cout << ans << "\n";
    return 0;
}