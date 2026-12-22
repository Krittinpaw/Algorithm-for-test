#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main()
{

    long long n, q;
    cin >> n >> q;
    vector<long long> resault(q);
    vector<long long> pref(n + 1);
    long long num;
    pref[0] = 0;

    for (int i = 1; i <= n; i++)
    {

        long long num;
        cin >> num;
        pref[i] += num + pref[i - 1];
    }

    long long start, target;
    for (int i = 0; i < q; i++)
    {
        cin >> start >> target;
        auto day = lower_bound(pref.begin() + start, pref.end(), pref[start - 1] + target);
        if (day == pref.end())
        {
            resault[i] = -1;
        }
        else
        {
            long long idx = day - pref.begin();
            resault[i] = (idx - start) + 1;
        }
    }

    for (int i = 0; i < resault.size(); i++)
    {

        cout << resault[i] << "\n";
    }

    return 0;
}