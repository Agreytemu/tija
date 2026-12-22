import { useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, MapPin, ShieldCheck, Upload } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import { navigate } from "../routing";
import locationData from "../data/tanzania-locations.compact.json";

type VerificationChoice = "UNVERIFIED" | "PENDING";

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.includes(",") ? result.split(",", 2)[1] : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function BusinessSetup() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [timezone] = useState("Africa/Dar_es_Salaam");
  const [businessType, setBusinessType] = useState("RETAIL");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [ward, setWard] = useState("");
  const [street, setStreet] = useState("");
  const [addressDetails, setAddressDetails] = useState("");
  const [verificationChoice, setVerificationChoice] = useState<VerificationChoice>("UNVERIFIED");
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const regions = locationData.regions;
  const selectedRegion = useMemo(() => regions.find((item) => item.name === region), [regions, region]);
  const districts = selectedRegion?.districts ?? [];
  const selectedDistrict = useMemo(() => districts.find((item) => item.name === district), [districts, district]);
  const wards = selectedDistrict?.wards ?? [];
  const selectedWard = useMemo(() => wards.find((item) => item.name === ward), [wards, ward]);
  const streets = selectedWard?.streets ?? [];

  const totalSteps = 4;
  const stepTitles = [
    "Business",
    "Location",
    "Verification",
    verificationChoice === "PENDING" ? "License" : "Review",
  ];

  function next() {
    setStatus("");
    if (step === 1 && name.trim().length < 2) {
      setStatus("Enter a business name.");
      return;
    }
    if (step === 2 && (!region || !district || !ward)) {
      setStatus("Select a region, district, and ward.");
      return;
    }
    setStep((current) => Math.min(totalSteps, current + 1));
  }

  function back() {
    setStatus("");
    setStep((current) => Math.max(1, current - 1));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    const token = localStorage.getItem("tija.accessToken");
    if (!token) {
      navigate("/login");
      return;
    }
    if (verificationChoice === "PENDING" && !licenseFile) {
      setStatus("Upload a business license to request verification.");
      return;
    }

    setLoading(true);
    window.dispatchEvent(new Event("tija-loading-show"));
    try {
      let license;
      if (licenseFile) {
        if (licenseFile.size > 10 * 1024 * 1024) {
          setStatus("The license file must be 10 MB or smaller.");
          setLoading(false);
          return;
        }
        license = {
          fileName: licenseFile.name,
          mimeType: licenseFile.type,
          base64: await fileToBase64(licenseFile),
        };
      }
      const response = await fetch("/api/v1/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name,
          timezone,
          businessType,
          region,
          district,
          ward,
          street: street || undefined,
          addressDetails: addressDetails || undefined,
          requestVerification: verificationChoice === "PENDING",
          license,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setStatus(payload?.error?.message ?? "Business setup failed.");
        return;
      }
      localStorage.setItem("tija.businessId", payload.data.id);
      navigate("/dashboard");
    } catch {
      setStatus("The TIJA API is unavailable. Make sure the server is running.");
    } finally {
      window.dispatchEvent(new Event("tija-loading-hide"));
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      heading="Set up your business."
      description="Complete each step once. You can use TIJA now and request verification later."
      title="Business setup"
      subtitle={`Step ${step} of ${totalSteps} — ${stepTitles[step - 1]}`}
      single
    >
      <div className="setup-progress" aria-label={`Step ${step} of ${totalSteps}`}>
        {stepTitles.map((title, index) => {
          const number = index + 1;
          return (
            <div className={`setup-progress-step ${number === step ? "active" : ""} ${number < step ? "complete" : ""}`} key={title}>
              <span>{number < step ? <Check size={13} /> : number}</span>
              <small>{title}</small>
            </div>
          );
        })}
      </div>

      <form className="auth-form setup-form" onSubmit={handleSubmit}>
        {step === 1 && (
          <>
            <div className="setup-section-heading"><span>1</span><div><strong>Business details</strong><p>Name and operating model.</p></div></div>
            <div className="form-field">
              <Label htmlFor="business-name">Business name</Label>
              <Input id="business-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} placeholder="For example: Amani Store" required />
            </div>
            <div className="form-field">
              <Label htmlFor="business-type">Business type</Label>
              <div className="setup-choice-grid">
                {[
                  { value: "RETAIL", title: "Retail", text: "Sell directly to customers." },
                  { value: "WHOLESALE", title: "Wholesale", text: "Sell in larger quantities." },
                ].map((option) => (
                  <label className={`setup-choice ${businessType === option.value ? "selected" : ""}`} key={option.value}>
                    <input type="radio" name="business-type" value={option.value} checked={businessType === option.value} onChange={() => setBusinessType(option.value)} />
                    <span><strong>{option.title}</strong><small>{option.text}</small></span>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="setup-section-heading"><MapPin size={18} /><div><strong>Business location</strong><p>Select the registered Tanzania location.</p></div></div>
            <div className="form-field">
              <Label htmlFor="business-region">Region</Label>
              <NativeSelect id="business-region" value={region} onChange={(event) => { setRegion(event.target.value); setDistrict(""); setWard(""); setStreet(""); }}>
                <option value="">Select region</option>
                {regions.map((item) => <option value={item.name} key={item.name}>{item.name}</option>)}
              </NativeSelect>
            </div>
            <div className="form-grid-two">
              <div className="form-field">
                <Label htmlFor="business-district">District / Council</Label>
                <NativeSelect id="business-district" value={district} onChange={(event) => { setDistrict(event.target.value); setWard(""); setStreet(""); }} disabled={!region}>
                  <option value="">Select district</option>
                  {districts.map((item) => <option value={item.name} key={item.name}>{item.name}</option>)}
                </NativeSelect>
              </div>
              <div className="form-field">
                <Label htmlFor="business-ward">Ward / Kata</Label>
                <NativeSelect id="business-ward" value={ward} onChange={(event) => { setWard(event.target.value); setStreet(""); }} disabled={!district}>
                  <option value="">Select ward</option>
                  {wards.map((item) => <option value={item.name} key={item.name}>{item.name}</option>)}
                </NativeSelect>
              </div>
            </div>
            <div className="form-field">
              <Label htmlFor="business-street">Street / Mtaa / Village</Label>
              {streets.length ? (
                <NativeSelect id="business-street" value={street} onChange={(event) => setStreet(event.target.value)} disabled={!ward}>
                  <option value="">Select street or mtaa</option>
                  {streets.map((item) => <option value={item} key={item}>{item}</option>)}
                </NativeSelect>
              ) : (
                <Input id="business-street" value={street} onChange={(event) => setStreet(event.target.value)} placeholder="Street, mtaa, or village" disabled={!ward} />
              )}
            </div>
            <div className="form-field">
              <Label htmlFor="business-address">Additional address details</Label>
              <Input id="business-address" value={addressDetails} onChange={(event) => setAddressDetails(event.target.value)} placeholder="Building, landmark, or directions" />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="setup-section-heading"><ShieldCheck size={18} /><div><strong>Verification status</strong><p>Choose how this business should start.</p></div></div>
            <div className="setup-choice-grid verification-grid">
              <label className={`setup-choice ${verificationChoice === "UNVERIFIED" ? "selected" : ""}`}>
                <input type="radio" name="verification" value="UNVERIFIED" checked={verificationChoice === "UNVERIFIED"} onChange={() => { setVerificationChoice("UNVERIFIED"); setLicenseFile(null); }} />
                <span><strong>Unverified</strong><small>Start using TIJA now. No license upload in setup.</small></span>
              </label>
              <label className={`setup-choice ${verificationChoice === "PENDING" ? "selected" : ""}`}>
                <input type="radio" name="verification" value="PENDING" checked={verificationChoice === "PENDING"} onChange={() => setVerificationChoice("PENDING")} />
                <span><strong>Verified</strong><small>Request verified status. Continue to a separate license-upload step.</small></span>
              </label>
            </div>
          </>
        )}

        {step === 4 && verificationChoice === "PENDING" && (
          <>
            <div className="setup-section-heading"><Upload size={18} /><div><strong>Upload business license</strong><p>This is separate from the previous setup steps.</p></div></div>
            <label className={`license-upload ${licenseFile ? "has-file" : ""}`} htmlFor="business-license">
              <Upload size={24} />
              <strong>{licenseFile ? licenseFile.name : "Choose a license file"}</strong>
              <small>PDF, JPG, PNG or WebP · Maximum 10 MB</small>
              <input id="business-license" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => setLicenseFile(event.target.files?.[0] ?? null)} />
            </label>
          </>
        )}

        {step === 4 && verificationChoice === "UNVERIFIED" && (
          <div className="setup-review">
            <ShieldCheck size={22} />
            <div><strong>Ready to create your business</strong><p>This business will start as unverified. You can request verification later.</p></div>
            <dl>
              <div><dt>Business</dt><dd>{name}</dd></div>
              <div><dt>Type</dt><dd>{businessType === "RETAIL" ? "Retail" : "Wholesale"}</dd></div>
              <div><dt>Location</dt><dd>{[street, ward, district, region].filter(Boolean).join(", ")}</dd></div>
            </dl>
          </div>
        )}

        {status && <p className="auth-error" role="alert">{status}</p>}
        <div className="setup-actions">
          {step > 1 && <Button type="button" variant="outline" onClick={back}><ArrowLeft size={15} /> Back</Button>}
          {step < totalSteps ? (
            <Button type="button" onClick={next}>Continue <ArrowRight size={15} /></Button>
          ) : (
            <Button type="submit" disabled={loading || (verificationChoice === "PENDING" && !licenseFile)}>
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? "Creating..." : verificationChoice === "PENDING" ? "Submit for verification" : "Create business"}
            </Button>
          )}
        </div>
      </form>
    </AuthLayout>
  );
}
