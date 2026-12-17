
import { LanguageId } from "../config/types";

export const DEFAULT_TEMPLATES: Record<LanguageId, string> = {
    cpp: `#include <iostream>
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

template <class T>
vector<T> input(T n){
    vector<T>s(n);
    for(ll i=0;i<n;i++) cin>>s[i];
    return s;
}

template <class T>
vector<T> sortedin(T n){
    vector<T>s(n);
    for(ll i=0;i<n;i++) cin>>s[i];
    sort(s.begin(),s.end());
    return s;
}

template <class T>
void print(vector<T> s){
    for(ll i=0;i<s.size();i++) cout<<s[i]<<" ";
    cout<<endl;
}

template <class T>
vector<T> presum(vector<T> s){
    for(ll i=1;i<s.size();i++) s[i]+=s[i-1];
    return s;
}

template <class T>
vector<bool> sieve(T n){
    vector<bool>s(max((T)2,n+1),true);
    s[0]=false;
    s[1]=false;
    for(ll i=2;i<n/i;i++){
        if(s[i]){
            for(ll j=i*i;j<n+1;j+=i){
                s[j]=false;
            }
        }
    }
    return s;
}

int main(){
    ll t=1;
    cin>>t;
    while(t--){
        ll n;
        cin>>n;
        $$
    }
}
`,

    python: `
import sys
from math import *

input = sys.stdin.readline


# Input array
def inp(n, typ=int):
    return list(map(typ, input().split()))


# Input and sort
def sortedin(n, typ=int):
    return sorted(inp(n, typ))


# Print array
def printarr(s):
    print(*s)


# Prefix sum
def presum(s):
    for i in range(1, len(s)):
        s[i] += s[i - 1]
    return s


# Sieve of Eratosthenes
def sieve(n):
    s = [True] * max(2, n + 1)

    s[0] = False
    s[1] = False

    for i in range(2, isqrt(n) + 1):
        if s[i]:
            for j in range(i * i, n + 1, i):
                s[j] = False

    return s


def solve():
    n = int(input())

    # $$


def main():
    t = int(input())

    for _ in range(t):
        solve()


if __name__ == "__main__":
    main()

`,

    java: `
import java.io.*;
import java.util.*;

public class Main {

    static class FastScanner {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st;

        String next() throws IOException {
            while (st == null || !st.hasMoreTokens()) {
                st = new StringTokenizer(br.readLine());
            }
            return st.nextToken();
        }

        int nextInt() throws IOException {
            return Integer.parseInt(next());
        }

        long nextLong() throws IOException {
            return Long.parseLong(next());
        }

        double nextDouble() throws IOException {
            return Double.parseDouble(next());
        }
    }

    static FastScanner sc = new FastScanner();
    static PrintWriter out = new PrintWriter(System.out);

    // Input array
    static int[] input(int n) throws IOException {
        int[] s = new int[n];
        for (int i = 0; i < n; i++) s[i] = sc.nextInt();
        return s;
    }

    static long[] inputLong(int n) throws IOException {
        long[] s = new long[n];
        for (int i = 0; i < n; i++) s[i] = sc.nextLong();
        return s;
    }

    // Input and sort
    static int[] sortedin(int n) throws IOException {
        int[] s = input(n);
        Arrays.sort(s);
        return s;
    }

    static long[] sortedinLong(int n) throws IOException {
        long[] s = inputLong(n);
        Arrays.sort(s);
        return s;
    }

    // Print array
    static void print(int[] s) {
        for (int x : s) out.print(x + " ");
        out.println();
    }

    static void print(long[] s) {
        for (long x : s) out.print(x + " ");
        out.println();
    }

    // Prefix sum
    static long[] presum(long[] s) {
        for (int i = 1; i < s.length; i++)
            s[i] += s[i - 1];
        return s;
    }

    static int[] presum(int[] s) {
        for (int i = 1; i < s.length; i++)
            s[i] += s[i - 1];
        return s;
    }

    // Sieve of Eratosthenes
    static boolean[] sieve(int n) {
        boolean[] s = new boolean[Math.max(2, n + 1)];
        Arrays.fill(s, true);

        s[0] = false;
        s[1] = false;

        for (int i = 2; i <= n / i; i++) {
            if (s[i]) {
                for (int j = i * i; j <= n; j += i)
                    s[j] = false;
            }
        }

        return s;
    }

    public static void main(String[] args) throws IOException {
        int t = 1;
        t = sc.nextInt();

        while (t-- > 0) {
            int n = sc.nextInt();

            $$

        }

        out.flush();
    }
}

`
};

export function getTemplateExtension(
    language: LanguageId
): string {
    switch (language) {
        case "cpp":
            return ".cpp";
        case "python":
            return ".py";
        case "java":
            return ".java";
    }
}
