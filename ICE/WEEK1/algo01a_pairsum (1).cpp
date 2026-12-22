#include<iostream>
#include<map>

using namespace std;

int main(){

//สินค้า N ชิ้น คือเราเอามาจับคู่บวกให้ได้ราคา k บาท (i<j)

// เพิ่มความเร็วในการรับ-ส่งข้อมูล
ios_base::sync_with_stdio(false);
cin.tie(NULL);

long long N,K;
cin >> N >> K;

map<long long, long long> box_count;
long long ans = 0;

for(int i = 0; i < N; i++){
   long long price;
   cin >> price;

    long long target = K - price; 
    if(box_count.count(target)){ 
        ans += box_count[target];
    }
    box_count[price]++;
}

cout<< ans << "\n";
return 0;

}