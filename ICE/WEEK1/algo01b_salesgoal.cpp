#include<iostream>
#include<vector>
#include <algorithm>
using namespace std;

int main(){


ios_base::sync_with_stdio(false);
cin.tie(NULL);
 

long long N,Q; 
cin >> N >> Q;

vector<long long> total_sales(N + 1, 0);

for(int i = 1; i <= N; i++){
    long long daily_sales;
    cin >> daily_sales;
    total_sales[i] = total_sales[i - 1] + daily_sales;
}

while(Q--){

    long long S,X;
    cin >> S >> X; 

    long long target_sales = total_sales[S - 1] + X;

    // ค้นหาตำแหน่งแรกในช่วงวันที่ S ถึง N ที่มียอดสะสม >= target_sales
        auto found_pos = lower_bound(
            total_sales.begin() + S,
            total_sales.end(),
            target_sales
        );

    if(found_pos == total_sales.end()){
        cout << -1 << "\n";
    } else {
        
            long long end_day = found_pos - total_sales.begin(); // วันที่ทำยอดถึงเป้า
            long long days_count = end_day - S + 1;          
            cout << days_count << "\n";
    }

}

return 0;

}
