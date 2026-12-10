# Vercel Environment Variables Setup - URGENT

## ⚠️ Current Issue
The frontend may fail to start with:
`VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be configured`

**Root Cause**: Vite embeds `VITE_` variables into the frontend at build time. They must be configured in Vercel before the deployment is built.

## 🚨 IMMEDIATE ACTION REQUIRED

### Step 1: Set Environment Variables in Vercel Dashboard

1. Open your Vercel project → **Settings** → **Environment Variables**.

2. Add these frontend variables:

   | Variable Name | Value |
   |--------------|-------|
   | `VITE_SUPABASE_URL` | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
   | `VITE_SUPABASE_ANON_KEY` | Your Supabase publishable key or legacy anon key |

   Select **Production** and **Preview** (and **Development** if you use Vercel's development environment).

   These values are included in browser code. Use only the publishable/anon key here; never use a Supabase secret or service-role key as a `VITE_` variable.

3. If the backend also needs these variables, configure them separately with their actual values in Vercel:

   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY`
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `MAX_FILE_SIZE`

### Step 2: Trigger a New Deployment

After setting or changing environment variables, create a new deployment so Vite rebuilds the frontend with them:

**Option A: Redeploy via Dashboard**
1. Go to: https://vercel.com/weslybackers/cartis2-new
2. Click the latest deployment
3. Click the ⋮ menu → **Redeploy**
4. Select **"Redeploy with existing Build Cache"**

**Option B**: Push a new commit to the connected branch.

### Step 3: Verify Configuration

Once redeployed, check this endpoint:
```
https://cartis2-new.vercel.app/api/check-env
```

**Expected Response**:
```json
{
  "status": "✅ All required variables configured",
  "requiredVariables": {
    "SUPABASE_URL": "✅ Set",
    "SUPABASE_SECRET_KEY": "✅ Set",
    "DATABASE_URL": "✅ Set",
    "JWT_SECRET": "✅ Set"
  }
}
```

### Step 4: Test File Upload

1. Go to your Vercel URL
2. Create a new notification
3. Upload an attachment
4. Should work without ENOENT error

## 🔍 Verify in Vercel Logs

After upload attempt, check Runtime Logs:
- Go to: https://vercel.com/weslybackers/cartis2-new
- Click latest deployment → **Runtime Logs**
- Filter by "saveFile"

**Should see**:
```
[saveFile] Using Supabase storage, bucket: attachments
[saveFile] Uploading to Supabase: notifications/123/file.pdf
[saveFile] Successfully uploaded to Supabase
```

## ❌ Common Mistakes

1. **Not redeploying after setting variables** 
   - Frontend `VITE_` values are captured during the build
   - Must create a new deployment after changing them

2. **Setting variables only for Production**
   - Add variables to each environment where the app is deployed

3. **Using anon key instead of service_role key**
   - The frontend must use the publishable/anon key
   - Keep service-role or secret keys server-side only

4. **Typos in variable names**
   - Must match exactly: `SUPABASE_URL` (not `SUPABASE_API_URL`)
   - Variable names are case-sensitive

## 🆘 Still Not Working?

### Check Environment Variables Are Actually Set
```
https://cartis2-new.vercel.app/api/check-env
```

If it shows "❌ Missing", the variables weren't saved or deployment didn't pick them up.

### Check Vercel Build Logs
1. Go to deployment
2. Click **"Building"** tab
3. Look for errors during build

### Check Runtime Logs for Actual Error
1. Try uploading a file
2. Immediately check Runtime Logs
3. Look for the full error stack trace

## 📋 Quick Checklist

- [ ] Set `SUPABASE_URL` in Vercel dashboard
- [ ] Set `SUPABASE_SECRET_KEY` in Vercel dashboard  
- [ ] Set `DATABASE_URL` in Vercel dashboard
- [ ] Set `JWT_SECRET` in Vercel dashboard
- [ ] Selected Production + Preview + Development for each
- [ ] Redeployed the application
- [ ] Checked `/api/check-env` shows all ✅
- [ ] Tested file upload
- [ ] Verified in Runtime Logs

## 🎯 Why This Happens

1. Vercel serverless functions run in read-only `/var/task/` directory
2. Cannot create local directories or write files to disk
3. MUST use external storage (Supabase Storage)
4. Environment variables from `.env` files don't work on Vercel
5. Must set them in Vercel dashboard

## ✅ Once Configured Correctly

Files will be stored in:
- **Supabase Storage** → `attachments` bucket
- **Path format**: `notifications/123/filename-timestamp.pdf`
- **Access**: Via authenticated API endpoints only (secure)

No more ENOENT errors! 🎉
