# SocialBooster V4

This V4 is a runnable local prototype of a legitimate social-media management platform.

## Included
- Customer registration/login
- bcrypt password hashing
- Session authentication
- Customer wallet
- Your UPI QR (`public/assets/upi-qr.jpg`)
- UTR payment submission
- Duplicate UTR protection
- Pending/Approved/Rejected payment states
- Admin dashboard
- Manual payment verification
- Wallet credit only after admin approval
- Order creation and wallet deduction
- Service catalog
- Responsive UI

## Windows setup
1. Extract the ZIP.
2. Open the folder.
3. Click the File Explorer address bar, type `cmd`, press Enter.
4. Run:
   npm install
5. Run:
   npm start
6. Open:
   http://localhost:3000

## Admin
Open:
   http://localhost:3000/admin.html

Default development admin:
Email: admin@socialbooster.local
Password: ChangeMe123!

BEFORE putting this online, change the admin credentials and SESSION_SECRET using environment variables:
ADMIN_EMAIL=your-admin-email
ADMIN_PASSWORD=your-strong-password
SESSION_SECRET=your-long-random-secret

## Important
This build is for legitimate social-media management services. It does not automate fake followers, likes, views, comments, saves, reposts, impressions, spam, or platform manipulation.

For production, replace the JSON data store with a hosted PostgreSQL database, add HTTPS, proper CSRF/rate-limit/security controls, backups, and an approved payment/merchant integration. Do not treat a UTR string alone as proof of payment; this version intentionally requires manual admin verification.
