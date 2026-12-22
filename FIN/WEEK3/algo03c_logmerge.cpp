#include<iostream>
#include<vector>
#include<algorithm>
#include<queue>
using namespace std;


int main(){

    int n,k;

    cin >> n >> k;
    priority_queue<long long, vector<long long>, greater<long long>> pq;



    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        pq.push(x);
    }

    if (n <= 1) {
        cout << 0 << '\n';
        return 0;
    }

    long long ans = 0;

    int rem = (n - 1) % (k - 1);
    if (rem > 0) {
        int take = rem + 1;
        long long sum = 0;
        for (int i = 0; i < take; i++) {
            sum += pq.top();
            pq.pop();
        }
        ans += sum;
        pq.push(sum);
    }


    while (pq.size() > 1) {
        long long sum = 0;
        for (int i = 0; i < k; i++) {
            sum += pq.top();
            pq.pop();
        }
        ans += sum;
        pq.push(sum);
    }

    cout << ans << '\n';
    return 0;


}

