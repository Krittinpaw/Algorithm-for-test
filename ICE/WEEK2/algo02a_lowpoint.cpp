#include<iostream>
#include<vector>
#include<algorithm>
using namespace std;

int main(){


int N,Q;
cin >> N >> Q;

vector<long long> height(N + 1);
for(int i = 1; i <= N; i++){
    cin >> height[i];
}

    int LOG = 18;
    vector<vector<long long>> st(LOG + 1, vector<long long>(N + 1));
    for (int i = 1; i <= N; i++) {
    st[0][i] = height[i];
}    

for (int j = 1; j <= LOG; j++) {
   
    for (int i = 1; i + (1 << j) - 1 <= N; i++) {
        st[j][i] = min(st[j - 1][i], st[j - 1][i + (1 << (j - 1))]);
    }
}

vector<int> lg(N + 1);
    lg[1] = 0;
    for (int i = 2; i <= N; i++) {
        lg[i] = lg[i / 2] + 1;
    }

while(Q--){

    int l,r;
    cin >> l >> r;


    int k = lg[r - l + 1];
    long long min_val = min(st[k][l], st[k][r - (1 << k) + 1]);

    
    cout << min_val << "\n";
}

return 0;
}

