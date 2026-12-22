#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main()
{

    long long n, k;
    cin >> n >> k;
    vector<int> a(n);

    for (int i = 0; i < n; i++)
    {
        cin >> a[i];
    }

    sort(a.begin(), a.end());

    long long cnt = 0;

    for (int i = 0; i < n - 1; i++)
    {
        auto lo = lower_bound(a.begin() + i + 1, a.end(), k - a[i]);
        auto hi = upper_bound(a.begin() + i + 1, a.end(), k - a[i]);
        
        cnt += hi - lo;

        
    }

    cout << cnt << endl;

    return 0;
}