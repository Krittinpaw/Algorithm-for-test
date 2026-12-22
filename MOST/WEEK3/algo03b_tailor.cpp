#include<iostream>
#include<algorithm>
#include<vector>
using namespace std;


struct user{

    long long p;
    long long d;
};


bool cmp(const user &a, const user &b) {
    return a.d < b.d;
}


int main(){


    int n;

    cin >> n;

    vector<user> list(n);
    for(int i = 0 ; i < n ; i++){

        cin >> list[i].p >> list[i].d;
    }


    sort(list.begin(),list.end(),cmp);


    long long cur = 0;
    long long ans = 0;


     for(int i = 0 ; i < n ; i++){

        cur += list[i].p;
        ans = max(ans , cur - list[i].d);
    }

    cout << ans << '\n';

    return 0;



}
