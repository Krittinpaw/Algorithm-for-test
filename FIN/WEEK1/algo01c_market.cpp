#include <iostream>
#include <vector>
#include <algorithm>
#include<set>
using namespace std;

int main()
{
    int Q;
    cin >> Q;

    long long choice, price;
    multiset<long long> sale;
    vector<long long> resault;

    for (int i = 0; i < Q; i++)
    {
        cin >> choice >> price;
        if (choice == 1)
        {
            sale.insert(price);
        }
        else if (choice == 2)
        {
            auto idx = sale.find(price);
            if (idx != sale.end())
            {
                sale.erase(idx);
            }
        }
        else if (choice == 3)
        {
            if (sale.empty())
            {
                resault.push_back(-1);
            }
            else
            {
                

                auto idxlow = sale.lower_bound(price);

                if (idxlow == sale.begin())
                {
                    resault.push_back(*idxlow);
                }
                else if (idxlow == sale.end())
                {
                    resault.push_back(*prev(idxlow));
                }
                else
                {
                    long long left_dis = price - *prev(idxlow);
                    long long right_dis = *idxlow - price;

                    if (left_dis <= right_dis)
                    {
                        resault.push_back(*prev(idxlow));
                    }
                    else
                    {
                        resault.push_back(*idxlow);
                    }
                }
            }
        }
    }

    for (int i = 0; i < resault.size(); i++)
    {
        cout << resault[i] << "\n";
    }

    return 0;
}