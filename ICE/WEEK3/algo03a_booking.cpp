#include<iostream>
#include<vector>
#include<algorithm>
using namespace std;

int main() {
    
    int N;
    cin >> N;
    

    //pair=คู่ลำดับ
    vector<pair<long long, long long>> requests(N);

    for(int i = 0; i < N; i++){

        long long s,f;
        cin >> s >> f;
        requests[i] = {f, s}; // f ขึ้นก่อน sort เรียงตามเวลาจบ

    }

    sort(requests.begin(), requests.end());

    int ans = 0;
    long long last_end = -1;

    for(int i = 0; i < N; i++){

        long long f = requests[i].first;
        long long s = requests[i].second;

        if(s >= last_end){
            ans++;
            last_end = f;
        }

    }

    cout << ans <<"\n";
    return 0;
}