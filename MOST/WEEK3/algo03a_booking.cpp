#include <iostream>
#include <algorithm>
#include <vector>
using namespace std;

struct user {
    int s;
    int f;
};


bool cmp(const user &a, const user &b) {
    return a.f < b.f;
}

int main() {


    int n;
    cin >> n;

    vector<user> list(n);


    for (int i = 0; i < n; i++) {
        cin >> list[i].s >> list[i].f;
    }

    sort(list.begin(),list.end(),cmp);

    int count = 0;
    int lastfinish = -1;


    for(int i = 0 ; i < n ; i++){


        if(list[i].s >= lastfinish){
            count++;
            lastfinish = list[i].f;
        }
    }

    cout << count << '\n';


    return 0;







}
