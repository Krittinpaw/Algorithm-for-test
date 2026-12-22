
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {

    int N, Q;
    cin >> N >> Q;

    int maxLevel = 20;

    // เก็บหัวหน้าของพนักงานแต่ละคน
    vector<int> manager(N + 1);//หัวหน้าตรงของ i
    vector<int> employeeLevel(N + 1, 0); //ความลึกของ พนง.

    // เก็บbossที่อยู่ห่างออกไป 2^k ชั้น
    vector<vector<int>> boss(maxLevel, vector<int>(N + 1));

    // ประธานบริษัทเป็นพนักงานหมายเลข 1
    manager[1] = 1;
    boss[0][1] = 1;

    // รับข้อมูลหัวหน้าของพนักงาน
    for (int i = 2; i <= N; i++) {
        cin >> manager[i];

        employeeLevel[i] = employeeLevel[manager[i]] + 1;

        boss[0][i] = manager[i];

        // เตรียมข้อมูลbossแต่ละระดับ
        for (int k = 1; k < maxLevel; k++) {
            boss[k][i] =
                boss[k - 1][boss[k - 1][i]];
        }
    }

    // รับคำถามและหาหัวหน้าร่วมที่ใกล้ที่สุด
    for (int i = 0; i < Q; i++) {

        int u, v;
        cin >> u >> v;

        // ทำให้พนักงานทั้งสองอยู่ระดับเดียวกัน
        if (employeeLevel[u] < employeeLevel[v]) {
            swap(u, v);
        }

        int difference = employeeLevel[u] - employeeLevel[v];

        for (int k = 0; k < maxLevel; k++) {
            if (difference & (1 << k)) {
                u = boss[k][u];
            }
        }

        // ถ้าเป็นคนเดียวกัน ให้ตอบได้เลย
        if (u == v) {
            cout << u << "\n";
            continue;
        }

        // ขยับขึ้นไปหาหัวหน้าร่วม
        for (int k = maxLevel - 1; k >= 0; k--) {
            if (boss[k][u] != boss[k][v]) {
                u = boss[k][u];
                v = boss[k][v];
            }
        }

        cout << manager[u] << "\n";
    }

    return 0;
}
