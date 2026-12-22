#include<iostream>
#include<vector>
#include <queue>
using namespace std;

int main(){

    int N,K;
    cin >> N >> K;

    if(N == 1){
        cout << 0 << "\n";
        return 0;
    }

    //greater น้อยไปมากตามโจทย์ priority_queue จะเป็นมากไปน้อยตามปกติ
    priority_queue<long long, vector<long long>, greater<long long>> files;
    vector<long long> arr(N);

    for(int i = 0; i < N; i++){
        cin >> arr[i];
        files.push(arr[i]);
    }

    //เพื่อให้รอบสุดท้ายรวมได้ K ไฟล์พอดี
    while ((files.size() - 1) % (K - 1) != 0) {
        files.push(0);
    }

    long long sum = 0;

    while (files.size() > 1) {
        long long current_sum = 0;
        for (int i = 0; i < K; i++) {
            current_sum += files.top();
            files.pop();
        }
        sum+=current_sum;
        files.push(current_sum);
    }

    
    cout << sum << "\n";
    return 0;
}