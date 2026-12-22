#include<iostream>
#include<vector>
#include<algorithm>
using namespace std;

int main() {

    int N;
    cin >> N;

    vector<pair<long long, long long>> tailor(N);

    for(int i = 0; i < N; i++){

        long long p,d;
        cin >> p >> d;
        tailor[i] = {d, p}; // d ขึ้นก่อน sort เรียงตามเวลานัดรับ
    }
    

    sort(tailor.begin(), tailor.end());

    long long maxwait = 0;
    long long last_end = 0; //ชม.ที่ตัดเสร็จ

    for(int i = 0; i < N; i++){

        long long d = tailor[i].first;
        long long p = tailor[i].second;

        last_end += p;
        
        if (last_end - d > maxwait) {
            maxwait = last_end - d;
        }

    }


    cout << maxwait <<"\n";



    return 0;
}