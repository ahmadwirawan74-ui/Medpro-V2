/**
 * Konfigurasi server lisensi MedPro.
 * - ENDPOINT: URL Web App Google Apps Script (Deploy → Web app). Isi setelah deploy, lalu build ulang
 *   (atau pengguna bisa menempelkannya di layar login → "Pengaturan server").
 * - PUBLIC_KEY: kunci publik untuk memverifikasi lisensi & token darurat. Pasangannya (kunci rahasia) hanya ada di
 *   Script Properties Apps Script milik admin. Mengganti kunci = semua pengguna perlu login ulang.
 */
export const LICENSE_ENDPOINT = "https://script.google.com/macros/s/AKfycbwMpXUVzw249JHU1zB6q1lUh93uihFsbFP4UaNxBR0VSJszlYA01QFSCLbIg2-HMwRt5Q/exec";
export const LICENSE_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAmfz3kkrb7XPZBHv3RbrX
PorY3kDNns6WA9p+4LNl8kNjkvz6erRSxYCCTUm1ouqqzgj5KGt/eVFbcTAl/l0L
2RjrDmjyjnsxlHiKGAvjS8NQGXled2Mg+gmlw7MmC7YOyB6QYQtEnci+eGnE1X7s
hUs3nFQ4T0yy2It1oTyNxppKrmGUW/bQwzfXWrK6GbHewwpC425zVJuWN5rY+6rb
+UGaqVl4JKP9PMVIijgyd/B/A+QLfPsViXkZ0ZXiisfIgONmzJHAW2VeRHKugLyj
F/GFndw3rtSigmm4NL+LG9F5o3xzAnuu8mMzuw4edUFTYGXJfNn1Lj/j67st29Jt
1wIDAQAB
-----END PUBLIC KEY-----`;
