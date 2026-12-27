# MobiLab registration desk

An interactive Next.js prototype for patient identification and duplicate review at a health camp. Use fictional data only. The browser stores the demo state in local storage. ABHA verification, network changes, the server recheck and supervisor access are simulated. No notifications are sent.

## Run locally

Use Node.js 22 and npm. From the folder containing package.json, run

```shell
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3100
```

Open [the register](http://127.0.0.1:3100/). For a production build, run `npm run build` followed by `npm start -- --hostname 127.0.0.1 --port 3100`.

## Walkthrough

Open **Demo scenarios** beside the page title and choose a patient. The sample panel stays visible through lookup, matching and visit confirmation. Record demo consent, then type the example or select **Fill sample details**. Choose **Search patients**. Check the suggested test and collection method before saving the visit. **New registration** opens an empty form without a sample.

- **Shared family phone** shows five people with one contact number. Confirm the person, register the visit and preview the printable slip. The patient QR and visit report code serve separate purposes.
- **Changed number** identifies a returning patient by details and offers physical collection when the saved phone differs.
- **Offline duplicate** limits lookup to the camp cache. Create a profile, register the visit and choose **Reconnect & sync**. Review the possible duplicate as a supervisor, link the records and try undoing the link.
- **Verified ABHA** finds an existing profile with a demo identifier.
- **No phone** lets the patient choose a physical collection point.

Use **Activity log** to inspect decisions and **Reset demo** to restore the original fictional records in this browser.

## UI references

The dark palette, lime buttons, offset shadows and ribbed background take inspiration from the supplied [Flatpass](https://flatpass.app/) screenshot. The print layout uses black text on white paper.

The patient lookup flow draws on [Bahmni patient registration](https://bahmni.atlassian.net/wiki/spaces/BAH/pages/5442240513/Patient%2BRegistration%2B2.0). Components include [shadcn/ui](https://ui.shadcn.com/) form controls and dialogs, adapted [Aceternity UI tabs](https://ui.aceternity.com/components/tabs) and the [Magic UI Number Ticker](https://magicui.design/docs/components/number-ticker) for the review count.
