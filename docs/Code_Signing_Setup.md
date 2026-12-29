# Signing the Skynet Setup .exe (Azure Artifact Signing)

> **Status (2026-12-29): set up and working.** OakBarn Brewery's Setup .exe is signed as **OAK BARN ENTERPRISES, INC.**
> (Azure account `skynetsigning`, certificate profile `SkynetSetup`). The first signed release was
> PR1075_Skynet-v.20261229_18_44. This page is kept so it can be done again (a new Azure account, a fork, or a renamed
> repository).

Windows **Smart App Control** blocks programs that are not signed. Signing puts a digital "seal" on the Setup .exe files
(and on the **Uninstall Skynet Panel.exe** inside them) that says who made them and that nobody changed them since. We use
**Microsoft Artifact Signing** (it used to be called *Trusted Signing*), which costs about **$10 a month** (the Basic plan;
check the price Azure shows you).

Once the six settings at the end of this page are in GitHub, every merge builds **signed** Setup .exe files by itself.
Without them the Setup .exe is built **unsigned**, so nothing breaks while you set this up.

You do these steps once. Do them in order. Each step says what to copy for later: keep a small note open
(Notepad is fine) and paste each value into it as you go. **None of these values is a password**, but keep the
note private anyway.

> **Good to know before you start**
> - The name on the signature is the name Microsoft checks in Step 5. A **company** (Organization) needs a public record
>   that matches (for example a D-U-N-S number at Dun & Bradstreet with the same legal name and address), a website the
>   company owns, and an email address **on that website's domain**. Microsoft may also ask for papers, such as a paid
>   domain registration receipt. OakBarn signs as the company.
> - A **person** (Individual) can sign only if they live in the **US or Canada**; the signature then shows their legal name.
> - Microsoft checks by hand. It takes **1 to 20 business days**, sometimes more if it asks for papers.

---

## Part A: Azure (the Microsoft side)

### Step 1. Make the Azure account
1. Go to <https://azure.microsoft.com/free> and sign up (or sign in) with your Microsoft account.
2. Finish the sign-up with a credit card (the subscription must be a paid one). When it's done you land on the
   **Azure portal** (<https://portal.azure.com>).

### Step 2. Turn on code signing for your subscription
1. In the search box at the top of the portal, type **Subscriptions** and open it.
2. **Copy the Subscription ID** into your note (label it *Subscription ID*).
3. Click the subscription's blue name. In its left list, open **Settings**, then **Resource providers**.
4. In **Filter by name**, type `CodeSigning`. Tick **Microsoft.CodeSigning**, click **Register**, and wait until it says
   **Registered** (click **Refresh**).

### Step 3. Make the signing account
1. In the top search box, type **Artifact Signing Accounts** and open it. Click **+ Create**.
2. Fill in: **Resource group**: **Create new**, `skynet-signing`. **Account name**: letters and numbers, starting with a
   letter (OakBarn's is `skynetsigning`). **Region**: **East US**. **Pricing tier**: **Basic**.
3. Click **Review + create**, then **Create**, then **Go to resource**.
4. **Copy the Account name** into your note (label it *Signing account*).
5. On the account's **Overview**, **copy the Account URI** (for East US: `https://eus.codesigning.azure.net/`) into your
   note (label it *Signing endpoint*).

### Step 4. Give yourself permission to do the identity check
1. In the signing account, open **Access control (IAM)**, then **+ Add > Add role assignment**.
2. In the search box above the role list, type `Identity Verifier`, click **Artifact Signing Identity Verifier**, then **Next**.
3. Click **+ Select members**, pick **yourself**, click **Select**, then **Review + assign** (twice).

### Step 5. The identity check
1. In the signing account, open **Objects > Identity validations** and click **+ New identity**.
2. Pick **Public**, then **Organization** (a company) or **Individual** (a person).
3. Type the legal name and address **exactly** as in the public record (company) or on your ID (person), fill in the rest,
   and click **Create**.
4. Answer Microsoft's emails (they go to the email address you gave) and upload what it asks for.
5. **Wait** until the status says **Completed**. You can do Steps 7 and 8 while you wait.

### Step 6. Make the certificate profile (after Step 5 says Completed)
1. In the signing account, open **Objects > Certificate profiles**, click **+ Create**, and pick **Public Trust**
   (not *Public Trust Test*).
2. **Certificate profile name** (at the very top of the panel; scroll up if you don't see it): `SkynetSetup`.
3. Leave **Program type** on **None**. **Verified CN and O**: pick your identity from Step 5.
4. Leave **Include street address** and **Include postal code** unticked (the city, state and country always show).
5. Click **Create**. It says *Creating* for a few minutes, then **Active**.
6. **Copy the profile name** into your note (label it *Certificate profile*).

The profile's **Expiry date** is only a few days ahead. That is normal: Microsoft renews these short-lived certificates by
itself, and every signed file carries a time stamp, so it stays valid after that date.

### Step 7. Make a login for GitHub (an App registration)
GitHub needs its own login to ask Azure to sign. It never gets a password: Azure just trusts builds that come from
the Skynet repository.
1. In the top search box, type **App registrations**, open it, and click **+ New registration**.
2. **Name**: `Skynet GitHub Signing`. Leave **Single tenant only** and leave the Redirect URI empty. Click **Register**.
3. On its **Overview**, copy two values into your note:
   - **Application (client) ID** (label it *Client ID*)
   - **Directory (tenant) ID** (label it *Tenant ID*)
   (The **Object ID** is not used.)

### Step 8. Tell Azure to trust Skynet's builds on GitHub
1. In the same App registration, open **Manage > Certificates & secrets**, the **Federated credentials** tab, then
   **+ Add credential**.
2. **Federated credential scenario**: **GitHub Actions deploying Azure resources**.
3. Fill in **exactly** (capitals and the underscore matter):
   - **Organization**: `oakbarn`
   - **Organization ID**: `201593964`
   - **Repository**: `Skynet_Brewery`
   - **Repository ID**: `1403573273`
   - **Entity type**: **Branch**
   - **GitHub branch name**: `claude/project-thread-vzxi0a`
   - **Name** (under *Credential details*, cannot be changed later): `skynet-release`. Leave Description and Audience.
4. Check the **Subject identifier** reads
   `repo:oakbarn@201593964/Skynet_Brewery@1403573273:ref:refs/heads/claude/project-thread-vzxi0a`, then click **Add**.

The two IDs are GitHub's own numbers for the owner and the repository (a fork has its own: Claude can look them up).
Repositories made after 2026-07-15 send this ID form to Azure; an older repository that has not switched sends
`repo:oakbarn/Skynet_Brewery:ref:refs/heads/...` instead, and then needs a second credential in that form.

### Step 9. Let the GitHub login sign
1. Go back to the signing account and open **Access control (IAM)** (on the account itself; the permission passes down to
   every certificate profile in it).
2. **+ Add > Add role assignment**. In the search box **above the role list** (not the big Azure search box at the top),
   type `Certificate Profile Signer`, click **Artifact Signing Certificate Profile Signer**, then **Next**.
3. Leave **User, group, or service principal**. Click **+ Select members**, type `Skynet GitHub Signing`, click it so it
   shows under *Selected members*, and click **Select**.
4. Click **Review + assign** (twice). The **Role assignments** tab now lists *Skynet GitHub Signing* (Service principal)
   under *Artifact Signing Certificate Profile Signer*.

---

## Part B: GitHub (the six settings)

### Step 10. Put the values in GitHub
1. Open <https://github.com/oakbarn/Skynet_Brewery/settings/secrets/actions>
   (GitHub > the Skynet_Brewery repository > **Settings** > **Secrets and variables** > **Actions**).
2. On the **Secrets** tab, click **New repository secret** three times:

   | Name (type it exactly) | Value (from your note) |
   |---|---|
   | `AZURE_CLIENT_ID` | Client ID (Step 7) |
   | `AZURE_TENANT_ID` | Tenant ID (Step 7) |
   | `AZURE_SUBSCRIPTION_ID` | Subscription ID (Step 2) |

   GitHub never shows a secret again after it is saved (an empty box on its page is normal). To change one, type the new
   value there and click **Update secret**.
3. Click the **Variables** tab, then **New repository variable** three times:

   | Name (type it exactly) | Value (from your note) |
   |---|---|
   | `SIGNING_ENDPOINT` | Signing endpoint (Step 3), for example `https://eus.codesigning.azure.net/` |
   | `SIGNING_ACCOUNT` | Signing account (Step 3), for example `skynetsigning` |
   | `SIGNING_PROFILE` | Certificate profile (Step 6), for example `SkynetSetup` |

---

## Part C: Check that it worked

1. Make a release without waiting for a merge: open
   <https://github.com/oakbarn/Skynet_Brewery/actions/workflows/panel-version.yml>, click **Run workflow**, leave the
   branch and the tick box as they are, and click **Run workflow** again. It takes about 3 minutes.
2. Open the newest release on <https://github.com/oakbarn/Skynet_Brewery/releases>. Its notes say
   **"This installer is signed (Microsoft Artifact Signing)."** If they still say *not signed*, tell Claude; the build log
   says what went wrong (the release was still made, just unsigned).
3. Download the Setup .exe, **right-click it > Properties**. A **Digital Signatures** tab shows the signer. Click it, then
   **Details**: it should say *This digital signature is OK*.

### Why Windows may still warn for a while
SmartScreen also looks at how many people have downloaded and run a program. A brand-new signature has no history yet,
so for a while Windows may still show *Windows protected your PC*, now with the **Publisher** filled in. Click
**More info**, then **Run anyway**. Microsoft gives no fixed number or date; trust builds as more people download and run
Setups signed with the same certificate profile. Smart App Control itself should stop *blocking* the signed Setup straight away.

---

## For Claude (how the build does it)
- `.github/workflows/panel-version.yml`: the step **Is signing set up?** checks all six settings. Only if all are there, it
  signs in to Azure with `azure/login@v2` (OIDC, so no stored password; the workflow has `id-token: write`), downloads
  Jsign 7.6 (checked against its SHA-256), and gets a short-lived pass with
  `az account get-access-token --resource https://codesigning.azure.net`. Any failure there leaves signing off and the
  release is still made.
- `tools/build-release.sh` passes `-DSIGN_SCRIPT=tools/sign-exe.sh` to NSIS only when everything is ready.
  `install/windows/SkynetBrewer.nsi` then signs the Uninstall .exe (`!uninstfinalize`, before it is packed inside) and the
  Setup .exe (`!finalize`). `tools/sign-exe.sh` never stops the build; it writes `release/signing.log`, which the release
  notes read.
- Jsign is used (not `azure/trusted-signing-action`) because that action only runs on Windows, and Skynet's Setup is built on
  Linux. Both use the same Azure service and settings.
- If the default branch is ever renamed, Step 8's branch name must be changed to match, or Azure refuses the sign-in.
