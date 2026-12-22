#include<iostream>
#include <set>
#include <cmath>
using namespace std;

int  main(){

    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    long long Q; //จน.เหตุการณ์
    cin >> Q;

    //เก็บค่าซ้ำได้เรียงลำดับเวลาค้นหา
    multiset<long long> market; // สร้างแผงน้อยไปมาก

    while(Q--){

        int type;
        long long val;
        cin >> type >> val;

        if(type == 1){

            market.insert(val);

        }

        else if(type == 2){

            auto target = market.find(val);
            if(target != market.end()){
                market.erase(target); //ลบสินค้าออก
            }
        }

         else if(type == 3){

           if(market.empty()){
                 cout<< -1 << "\n";
                 continue;
           }

           auto target = market.lower_bound(val);

           if (target == market.begin()) {
                // ทุกชิ้นบนแผงแพงกว่าหรือเท่ากับ val 
                cout << *target << "\n";
            }

            else if (target == market.end()) {
                // ทุกชิ้นบนแผงถูกกว่า val 
                cout << *prev(target) << "\n";
            }

            else {
                // มีทั้งตัวฝั่งขวาและฝั่งซ้ายเทียบระยะห่าง
                long long right_val = *target;
                long long left_val = *prev(target);

                if (abs(val - left_val) <= abs(right_val - val)) {
                    
                    cout << left_val << "\n";
                } else {
                    cout << right_val << "\n";
                }
            }
        }
        
    }

    return 0;
}