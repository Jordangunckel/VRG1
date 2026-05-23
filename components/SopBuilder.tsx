"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Card, SectionTitle } from "@/components/Card";

type Option = string | { label: string; value: string };
type MapAreaSelection = {
  center: {
    lat: number;
    lng: number;
  };
  radiusMeters: number;
  radiusMiles: number;
};
type ServiceValue = string | boolean | MapAreaSelection | null;
type ServiceValues = Record<string, ServiceValue>;
type SopValues = Record<string, ServiceValues>;

declare global {
  interface Window {
    google?: any;
    __valleyGoogleMapsPromise?: Promise<any>;
  }
}

type FieldDefinition = {
  key: string;
  label: string;
  type: "text" | "select" | "radio" | "checkbox" | "notice" | "mapArea";
  options?: Option[];
  notice?: string;
  helper?: string;
  required?: boolean;
  showWhen?: (values: ServiceValues) => boolean;
};

type ServiceDefinition = {
  key: string;
  title: string;
  question: string;
  fields?: FieldDefinition[];
};

type SectionDefinition = {
  key: string;
  title: string;
  description: string;
  services: ServiceDefinition[];
};

const automaticManualOptions = [
  { value: "automatic", label: "Automatically when file reaches selected CRM status (Recommended)" },
  { value: "manual", label: "Team member manually creates task" }
];

const manualTaskNotice =
  "Our system only detects assigned tasks. Tags, internal notes, and comments will not trigger this workflow. By selecting manual task creation, you agree to follow Valley Ridge's task submission instructions.";

const permitManualNotice =
  "Our system only detects assigned tasks. Tags, internal notes, and comments will not trigger permit requests. By selecting manual task creation, you agree to follow Valley Ridge's permit task submission instructions.";

const companyFields = [
  { key: "companyName", label: "Company Name", type: "text", options: [] },
  { key: "mainPointOfContact", label: "Main Point of Contact", type: "text", options: [] },
  { key: "preferredCommunicationMethod", label: "Preferred Communication Method", type: "select", options: ["Email", "Text", "Phone", "Slack", "CRM Notes Only"] },
  { key: "crmUsed", label: "CRM Used", type: "select", options: ["JobNimbus", "AccuLynx", "Other"] },
  { key: "primaryTargetCustomer", label: "Primary Target Customer", type: "select", options: ["Insurance", "Retail", "Both"] },
  { key: "projectType", label: "Project Type", type: "select", options: ["Residential", "Commercial", "Both"] },
  { key: "serviceArea", label: "Service Area", type: "text", options: [] },
  { key: "businessHours", label: "Business Hours", type: "text", options: [] },
  { key: "emergencyContact", label: "Emergency Contact", type: "text", options: [] }
] as const;

const sections: SectionDefinition[] = [
  {
    key: "leads",
    title: "Leads",
    description: "Configure how new leads are identified, assigned, and followed up.",
    services: [
      {
        key: "leadFollowUp",
        title: "Lead Follow-Up",
        question: "Do you want Valley Ridge to follow up with leads?",
        fields: [
          {
            key: "leadIdentification",
            label: "How should Valley Ridge identify leads needing follow-up?",
            type: "radio",
            options: [
              { value: "automatic", label: "Automatically when lead enters selected CRM status (Recommended)" },
              { value: "manual", label: "Team member manually creates follow-up task" }
            ]
          },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.leadIdentification === "automatic" },
          {
            key: "followUpFrequency",
            label: "Lead Follow-Up Frequency",
            type: "select",
            options: [
              "Every other day for 1 week, then 2x per week, then once per week, then once per month until told to stop (Recommended)",
              "Custom Logic"
            ],
            showWhen: (values) => values.leadIdentification === "automatic"
          },
          {
            key: "lostStatusLeadFollowUp",
            label: "Should Valley Ridge follow up with lost status leads?",
            type: "radio",
            options: ["Yes", "No"]
          },
          {
            key: "lostStatusFollowUpFrequency",
            label: "Lost Status Lead Follow-Up Frequency",
            type: "select",
            options: ["Once a month (Recommended)", "Custom Logic"],
            showWhen: (values) => values.lostStatusLeadFollowUp === "Yes"
          },
          {
            key: "manualNotice",
            label: "Manual workflow notice",
            type: "notice",
            notice:
              "Our system only detects assigned tasks. Tags, internal notes, and comments will not trigger lead follow-up. By selecting manual task creation, you agree to follow Valley Ridge's task submission instructions.",
            showWhen: (values) => values.leadIdentification === "manual"
          },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.leadIdentification === "manual" }
        ]
      },
      {
        key: "insuranceColdCallOutreach",
        title: "Insurance Cold Call Outreach",
        question: "Do you want Valley Ridge to perform insurance cold call outreach?",
        fields: [
          {
            key: "coldCallBillingNotice",
            label: "Cold call outreach billing notice",
            type: "notice",
            notice: "Insurance cold call outreach is billed at $300 per lead generated, charged only once the job is moved to approved."
          },
          {
            key: "targetCallArea",
            label: "Target Calling Area",
            type: "mapArea",
            helper: "Draw a circular calling area on the map. Valley Ridge will use this selected area for insurance cold call outreach.",
            required: true
          },
          {
            key: "leadAssignmentOwner",
            label: "Do you want Valley Ridge to assign leads or do you want to manually assign leads?",
            type: "radio",
            options: [
              { value: "valleyRidgeAssigns", label: "Valley Ridge assigns leads" },
              { value: "clientAssigns", label: "We will manually assign leads" }
            ]
          },
          {
            key: "assignmentMethod",
            label: "How should cold call leads be assigned?",
            type: "radio",
            options: ["Round Robin", "Territory Based", "Sales Leaderboard", "Custom Logic"],
            showWhen: (values) => values.leadAssignmentOwner === "valleyRidgeAssigns"
          },
          {
            key: "manualAssignmentResponsiblePerson",
            label: "Who should be responsible for manually assigning cold call leads?",
            type: "text",
            showWhen: (values) => values.leadAssignmentOwner === "clientAssigns"
          }
        ]
      }
    ]
  },
  {
    key: "presale",
    title: "Presale",
    description: "Set rules for adjuster coordination, scope follow-up, supplements, measurements, and estimates.",
    services: [
      {
        key: "adjusterAppointmentCoordination",
        title: "Adjuster Appointment Coordination",
        question: "Do you want Valley Ridge to coordinate adjuster appointments?",
        fields: [
          { key: "identificationMethod", label: "How should Valley Ridge identify files needing adjuster coordination?", type: "radio", options: automaticManualOptions },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.identificationMethod === "automatic" },
          { key: "manualNotice", label: "Manual workflow notice", type: "notice", notice: manualTaskNotice, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "scheduler", label: "Who schedules the adjuster appointment?", type: "radio", options: ["Valley Ridge", "Sales Rep", "Client Office Staff"] },
          { key: "reminderMethod", label: "Appointment Reminder Method", type: "radio", options: ["Text Only", "Call Only", "Text + Call (Recommended)"] }
        ]
      },
      {
        key: "scopeOfLossFollowUp",
        title: "Scope of Loss Follow-Up",
        question: "Do you want Valley Ridge to follow up on scope of loss?",
        fields: [
          { key: "identificationMethod", label: "How should Valley Ridge identify files needing scope follow-up?", type: "radio", options: automaticManualOptions },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.identificationMethod === "automatic" },
          { key: "manualNotice", label: "Manual workflow notice", type: "notice", notice: manualTaskNotice, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "frequency", label: "Scope Follow-Up Frequency", type: "select", options: ["Weekly (Recommended)", "Custom"] }
        ]
      },
      {
        key: "supplementFollowUp",
        title: "Supplement Follow-Up",
        question: "Do you want Valley Ridge to follow up on supplements?",
        fields: [
          { key: "identificationMethod", label: "How should Valley Ridge identify files needing supplement follow-up?", type: "radio", options: automaticManualOptions },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.identificationMethod === "automatic" },
          { key: "manualNotice", label: "Manual workflow notice", type: "notice", notice: manualTaskNotice, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "frequency", label: "Supplement Follow-Up Frequency", type: "select", options: ["Weekly (Recommended)", "Custom"] }
        ]
      },
      {
        key: "measurements",
        title: "Measurements",
        question: "Do you want Valley Ridge to order measurements?",
        fields: [
          { key: "identificationMethod", label: "How should Valley Ridge know measurements are needed?", type: "radio", options: automaticManualOptions },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.identificationMethod === "automatic" },
          { key: "manualNotice", label: "Manual workflow notice", type: "notice", notice: manualTaskNotice, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "provider", label: "Preferred Measurement Provider", type: "select", options: ["EagleView", "Roofr", "GAF QuickMeasure", "Hover", "Other"] }
        ]
      },
      {
        key: "estimates",
        title: "Estimates",
        question: "Do you want Valley Ridge to create estimates?",
        fields: [
          { key: "identificationMethod", label: "How should Valley Ridge know estimates are needed?", type: "radio", options: automaticManualOptions },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.identificationMethod === "automatic" },
          { key: "manualNotice", label: "Manual workflow notice", type: "notice", notice: manualTaskNotice, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "deliveryPreference", label: "Estimate Delivery Preference", type: "select", options: ["Create Draft Only", "Create and Notify Rep (Recommended)", "Create and Send to Homeowner"] }
        ]
      }
    ]
  },
  {
    key: "production",
    title: "Production",
    description: "Define production handoffs for material orders and permit requests.",
    services: [
      {
        key: "materialOrders",
        title: "Material Orders",
        question: "Do you want Valley Ridge to build material orders?",
        fields: [
          { key: "identificationMethod", label: "How should Valley Ridge know materials are ready?", type: "radio", options: automaticManualOptions },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.identificationMethod === "automatic" },
          { key: "manualNotice", label: "Manual workflow notice", type: "notice", notice: manualTaskNotice, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "afterOrderAction", label: "What should Valley Ridge do after building the material order?", type: "radio", options: ["Save Draft Only", "Send for Approval (Recommended)", "Submit Directly to Supplier"] },
          { key: "preferredSupplier", label: "Preferred Supplier", type: "select", options: ["ABC Supply", "SRS", "Beacon", "Other"] }
        ]
      },
      {
        key: "pullingPermits",
        title: "Pulling Permits",
        question: "Do you want Valley Ridge to pull permits?",
        fields: [
          {
            key: "notificationMethod",
            label: "How will Valley Ridge be notified to pull the permit?",
            type: "radio",
            options: [
              { value: "automatic", label: "Automatically when file reaches \"Pull Permit\" status in CRM (Recommended)" },
              { value: "manual", label: "Team member manually creates permit task" }
            ]
          },
          { key: "manualNotice", label: "Permit manual workflow notice", type: "notice", notice: permitManualNotice, showWhen: (values) => values.notificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.notificationMethod === "manual" }
        ]
      }
    ]
  },
  {
    key: "postSale",
    title: "Post Sale",
    description: "Configure closeout, payment, warranty, review, referral, and thank-you gift workflows.",
    services: [
      {
        key: "financialWorksheet",
        title: "Financial Worksheet",
        question: "Do you want Valley Ridge to create financial worksheets?",
        fields: [
          { key: "identificationMethod", label: "How should Valley Ridge identify completed jobs?", type: "radio", options: automaticManualOptions },
          { key: "crmStatusTrigger", label: "CRM Status Trigger", type: "text", showWhen: (values) => values.identificationMethod === "automatic" },
          { key: "manualNotice", label: "Manual workflow notice", type: "notice", notice: manualTaskNotice, showWhen: (values) => values.identificationMethod === "manual" },
          { key: "manualAgreement", label: "I Agree", type: "checkbox", required: true, showWhen: (values) => values.identificationMethod === "manual" }
        ]
      },
      {
        key: "cocAndInvoices",
        title: "C.O.C. & Invoices",
        question: "Do you want Valley Ridge to create and send C.O.C.s and invoices?",
        fields: [
          { key: "cocRecipients", label: "Who should receive C.O.C.s?", type: "radio", options: ["Homeowner", "Insurance Carrier", "Both (Recommended)"] },
          { key: "invoiceDeliveryMethod", label: "Invoice Delivery Method", type: "select", options: ["Email", "CRM Portal", "Text Message", "Multiple Methods"] }
        ]
      },
      {
        key: "finalPaymentFollowUp",
        title: "Final Payment Follow-Up",
        question: "Do you want Valley Ridge to follow up on final payments?",
        fields: [
          { key: "followUpRecipient", label: "Who should Valley Ridge follow up with?", type: "radio", options: ["Insurance Company", "Homeowner", "Both (Recommended)"] },
          { key: "frequency", label: "Final Payment Follow-Up Frequency", type: "select", options: ["Weekly (Recommended)", "Custom"] }
        ]
      },
      {
        key: "warranties",
        title: "Warranties",
        question: "Do you want Valley Ridge to send warranties?",
        fields: [{ key: "warrantyType", label: "Warranty Type", type: "select", options: ["Manufacturer Only", "Workmanship Only", "Both (Recommended)"] }]
      },
      {
        key: "reviewRequests",
        title: "Review Requests",
        question: "Do you want Valley Ridge to request customer reviews?",
        fields: [{ key: "reviewPlatform", label: "Preferred Review Platform", type: "select", options: ["Google (Recommended)", "Facebook", "Both"] }]
      },
      {
        key: "referralRequests",
        title: "Referral Requests",
        question: "Do you want Valley Ridge to request referrals?"
      },
      {
        key: "thankYouGifts",
        title: "Thank You Gifts",
        question: "Do you want Valley Ridge to coordinate thank-you gifts?",
        fields: [{ key: "giftType", label: "Gift Type", type: "select", options: ["Gift Card", "Handwritten Card", "Branded Merchandise", "Custom"] }]
      }
    ]
  }
];

const inputClass = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

function optionLabel(option: Option) {
  return typeof option === "string" ? option : option.label;
}

function optionValue(option: Option) {
  return typeof option === "string" ? option : option.value;
}

function needsDetail(value: ServiceValue | undefined) {
  return typeof value === "string" && /\b(other|custom)\b/i.test(value);
}

function isMapAreaSelection(value: ServiceValue | undefined): value is MapAreaSelection {
  return typeof value === "object" && value !== null && "center" in value && "radiusMiles" in value;
}

function isMissingRequiredValue(value: ServiceValue | undefined) {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  return false;
}

function emptyCompanyInformation() {
  return Object.fromEntries(companyFields.map((field) => [field.key, ""])) as Record<string, string>;
}

function visibleFields(service: ServiceDefinition, values: ServiceValues) {
  return (service.fields ?? []).filter((field) => !field.showWhen || field.showWhen(values));
}

function cleanServiceValues(service: ServiceDefinition, values: ServiceValues) {
  if (values.enabled !== "yes") {
    return { enabled: false };
  }

  return visibleFields(service, values).reduce<ServiceValues>(
    (cleaned, field) => {
      if (field.type === "notice") {
        return cleaned;
      }

      const value = values[field.key];
      if (value !== undefined && value !== null && value !== "") {
        cleaned[field.key] = value;
      }

      const detailsKey = `${field.key}Details`;
      const detailsValue = values[detailsKey];
      if (needsDetail(value) && detailsValue) {
        cleaned[detailsKey] = detailsValue;
      }

      return cleaned;
    },
    { enabled: true }
  );
}

export function SopBuilder() {
  const [companyInformation, setCompanyInformation] = useState<Record<string, string>>(emptyCompanyInformation);
  const [sopValues, setSopValues] = useState<SopValues>({});
  const [savedPreview, setSavedPreview] = useState<Record<string, unknown> | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const serviceLookup = useMemo(() => sections.flatMap((section) => section.services), []);

  function updateCompanyField(key: string, value: string) {
    setCompanyInformation((current) => ({ ...current, [key]: value }));
  }

  function updateServiceField(serviceKey: string, fieldKey: string, value: ServiceValue) {
    setSopValues((current) => ({
      ...current,
      [serviceKey]: {
        ...current[serviceKey],
        [fieldKey]: value
      }
    }));
  }

  function buildOutput() {
    return {
      companyInformation,
      services: Object.fromEntries(
        sections.map((section) => [
          section.key,
          Object.fromEntries(
            section.services.map((service) => {
              const values = sopValues[service.key] ?? {};
              return [service.key, cleanServiceValues(service, values)];
            })
          )
        ])
      ),
      savedAt: new Date().toISOString()
    };
  }

  function validateRequiredFields() {
    return serviceLookup.flatMap((service) => {
      const values = sopValues[service.key] ?? {};
      if (values.enabled !== "yes") {
        return [];
      }

      return visibleFields(service, values)
        .filter((field) => {
          if (!field.required) {
            return false;
          }

          if (field.type === "checkbox") {
            return values[field.key] !== true;
          }

          return isMissingRequiredValue(values[field.key]);
        })
        .map((field) => (field.type === "checkbox" ? `${service.title}: please check "I Agree" before saving.` : `${service.title}: ${field.label} is required.`));
    });
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateRequiredFields();
    setErrors(validationErrors);

    if (validationErrors.length > 0) {
      setSavedPreview(null);
      return;
    }

    setSavedPreview(buildOutput());
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <Card>
        <SectionTitle
          title="Company Information"
          description="Basic operating context Valley Ridge uses to shape service workflows and communication rules."
        />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {companyFields.map((field) => (
            <div key={field.key}>
              <label className="text-sm font-medium text-slate-700" htmlFor={field.key}>
                {field.label}
              </label>
              {field.type === "select" ? (
                <>
                  <select id={field.key} className={inputClass} value={companyInformation[field.key]} onChange={(event) => updateCompanyField(field.key, event.target.value)}>
                    <option value="">Select an option</option>
                    {field.options.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                  {needsDetail(companyInformation[field.key]) ? (
                    <input
                      className={`${inputClass} mt-2`}
                      placeholder={`Enter ${field.label.toLowerCase()} details`}
                      value={companyInformation[`${field.key}Details`] ?? ""}
                      onChange={(event) => updateCompanyField(`${field.key}Details`, event.target.value)}
                    />
                  ) : null}
                </>
              ) : (
                <input id={field.key} className={inputClass} value={companyInformation[field.key]} onChange={(event) => updateCompanyField(field.key, event.target.value)} />
              )}
            </div>
          ))}
        </div>
      </Card>

      {sections.map((section) => (
        <Card key={section.key}>
          <SectionTitle title={section.title} description={section.description} />
          <div className="grid gap-4">
            {section.services.map((service) => (
              <ServiceCard key={service.key} service={service} values={sopValues[service.key] ?? {}} onChange={updateServiceField} />
            ))}
          </div>
        </Card>
      ))}

      {errors.length > 0 ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">Please resolve these items before saving:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="sticky bottom-4 flex justify-end">
        <button type="submit" className="rounded-md bg-forest-700 px-5 py-3 text-sm font-semibold text-white shadow-soft hover:bg-forest-800">
          Save SOP Preferences
        </button>
      </div>

      {savedPreview ? (
        <Card>
          <SectionTitle title="Saved SOP JSON Preview" description="This preview is stored in local state only. No backend write happens yet." />
          <pre className="max-h-[520px] overflow-auto rounded-md bg-slate-950 p-4 text-xs leading-6 text-slate-100">{JSON.stringify(savedPreview, null, 2)}</pre>
        </Card>
      ) : null}
    </form>
  );
}

function ServiceCard({
  service,
  values,
  onChange
}: {
  service: ServiceDefinition;
  values: ServiceValues;
  onChange: (serviceKey: string, fieldKey: string, value: ServiceValue) => void;
}) {
  const enabled = values.enabled === "yes";

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-950">{service.title}</h3>
          <p className="mt-1 text-sm text-slate-600">{service.question}</p>
        </div>
        <div className="flex rounded-md border border-slate-300 bg-white p-1">
          {["yes", "no"].map((answer) => (
            <label key={answer} className={`cursor-pointer rounded px-4 py-2 text-sm font-semibold ${values.enabled === answer ? "bg-forest-700 text-white" : "text-slate-700"}`}>
              <input className="sr-only" type="radio" name={`${service.key}-enabled`} value={answer} checked={values.enabled === answer} onChange={() => onChange(service.key, "enabled", answer)} />
              {answer === "yes" ? "Yes" : "No"}
            </label>
          ))}
        </div>
      </div>

      {enabled ? (
        <div className="mt-4 grid gap-4">
          {(service.fields ?? []).length > 0 ? (
            (service.fields ?? []).map((field) => {
              // Conditional SOP logic is centralized here so hidden workflow options are not rendered until the controlling choice is selected.
              if (field.showWhen && !field.showWhen(values)) {
                return null;
              }

              return <FieldRenderer key={field.key} serviceKey={service.key} field={field} values={values} onChange={onChange} />;
            })
          ) : (
            <p className="rounded-md bg-white px-3 py-2 text-sm text-slate-500">No additional SOP options are needed for this service yet.</p>
          )}
        </div>
      ) : values.enabled === "no" ? (
        <p className="mt-4 rounded-md bg-white px-3 py-2 text-sm text-slate-500">This service is turned off. Related SOP options are hidden.</p>
      ) : null}
    </div>
  );
}

function FieldRenderer({
  serviceKey,
  field,
  values,
  onChange
}: {
  serviceKey: string;
  field: FieldDefinition;
  values: ServiceValues;
  onChange: (serviceKey: string, fieldKey: string, value: ServiceValue) => void;
}) {
  const value = values[field.key];

  if (field.type === "notice") {
    return <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">{field.notice}</div>;
  }

  if (field.type === "checkbox") {
    return (
      <label className="flex items-start gap-3 rounded-md border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800">
        <input className="mt-0.5 h-4 w-4 accent-forest-700" type="checkbox" checked={value === true} onChange={(event) => onChange(serviceKey, field.key, event.target.checked)} />
        <span>{field.label}</span>
      </label>
    );
  }

  if (field.type === "mapArea") {
    return (
      <GoogleMapAreaSelector
        label={field.label}
        helper={field.helper}
        value={isMapAreaSelection(value) ? value : null}
        fallbackValue={typeof value === "string" ? value : ""}
        onChange={(area) => onChange(serviceKey, field.key, area)}
      />
    );
  }

  return (
    <div>
      <p className="text-sm font-medium text-slate-700">{field.label}</p>
      {field.helper ? <p className="mt-1 text-xs text-slate-500">{field.helper}</p> : null}

      {field.type === "text" ? (
        <input className={inputClass} value={(value as string) ?? ""} placeholder="Enter details" onChange={(event) => onChange(serviceKey, field.key, event.target.value)} />
      ) : null}

      {field.type === "select" ? (
        <>
          <select className={inputClass} value={(value as string) ?? ""} onChange={(event) => onChange(serviceKey, field.key, event.target.value)}>
            <option value="">Select an option</option>
            {(field.options ?? []).map((option) => (
              <option key={optionValue(option)} value={optionValue(option)}>
                {optionLabel(option)}
              </option>
            ))}
          </select>
          {needsDetail(value) ? <OtherOrCustomInput serviceKey={serviceKey} fieldKey={field.key} values={values} onChange={onChange} /> : null}
        </>
      ) : null}

      {field.type === "radio" ? (
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          {(field.options ?? []).map((option) => (
            <label key={optionValue(option)} className={`cursor-pointer rounded-md border px-3 py-2 text-sm ${value === optionValue(option) ? "border-forest-700 bg-forest-50 text-forest-900" : "border-slate-200 bg-white text-slate-700"}`}>
              <input className="sr-only" type="radio" name={`${serviceKey}-${field.key}`} checked={value === optionValue(option)} onChange={() => onChange(serviceKey, field.key, optionValue(option))} />
              {optionLabel(option)}
            </label>
          ))}
          {needsDetail(value) ? (
            <div className="md:col-span-2">
              <OtherOrCustomInput serviceKey={serviceKey} fieldKey={field.key} values={values} onChange={onChange} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function OtherOrCustomInput({
  serviceKey,
  fieldKey,
  values,
  onChange
}: {
  serviceKey: string;
  fieldKey: string;
  values: ServiceValues;
  onChange: (serviceKey: string, fieldKey: string, value: ServiceValue) => void;
}) {
  const detailsKey = `${fieldKey}Details`;

  return (
    <input
      className={`${inputClass} mt-2`}
      placeholder="Add details"
      value={(values[detailsKey] as string) ?? ""}
      onChange={(event) => onChange(serviceKey, detailsKey, event.target.value)}
    />
  );
}

function GoogleMapAreaSelector({
  label,
  helper,
  value,
  fallbackValue,
  onChange
}: {
  label: string;
  helper?: string;
  value: MapAreaSelection | null;
  fallbackValue: string;
  onChange: (area: MapAreaSelection | string | null) => void;
}) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapNodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const placingRef = useRef(false);
  const radiusMilesRef = useRef(value?.radiusMiles ?? 10);
  const [mapStatus, setMapStatus] = useState<"missing-key" | "loading" | "ready" | "error">(apiKey ? "loading" : "missing-key");
  const [isPlacing, setIsPlacing] = useState(false);
  const [radiusMiles, setRadiusMiles] = useState(value?.radiusMiles ?? 10);

  useEffect(() => {
    if (value?.radiusMiles) {
      radiusMilesRef.current = value.radiusMiles;
      setRadiusMiles(value.radiusMiles);
    }
  }, [value?.radiusMiles]);

  useEffect(() => {
    if (!apiKey) {
      setMapStatus("missing-key");
      return;
    }

    let cancelled = false;
    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (!cancelled) {
          setMapStatus("ready");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMapStatus("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  useEffect(() => {
    if (mapStatus !== "ready" || !mapNodeRef.current || mapRef.current || !window.google?.maps) {
      return;
    }

    const google = window.google;
    const startingCenter = value?.center ?? { lat: 39.7684, lng: -86.1581 };
    const listeners: any[] = [];

    const map = new google.maps.Map(mapNodeRef.current, {
      center: startingCenter,
      zoom: value ? 10 : 8,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false
    });
    mapRef.current = map;

    const emitSelection = () => {
      const circle = circleRef.current;
      if (!circle) {
        return;
      }

      const center = circle.getCenter();
      const radiusMeters = Number(circle.getRadius());
      const nextRadiusMiles = Number((radiusMeters / 1609.344).toFixed(2));
      radiusMilesRef.current = nextRadiusMiles;
      setRadiusMiles(nextRadiusMiles);
      onChange({
        center: {
          lat: Number(center.lat().toFixed(6)),
          lng: Number(center.lng().toFixed(6))
        },
        radiusMeters: Math.round(radiusMeters),
        radiusMiles: nextRadiusMiles
      });
    };

    const createOrUpdateCircle = (center: { lat: number; lng: number }, radiusMeters: number) => {
      if (!circleRef.current) {
        circleRef.current = new google.maps.Circle({
          map,
          center,
          radius: radiusMeters,
          strokeColor: "#2f6f46",
          strokeOpacity: 0.95,
          strokeWeight: 2,
          fillColor: "#2f6f46",
          fillOpacity: 0.18,
          editable: true,
          draggable: true
        });
        listeners.push(circleRef.current.addListener("center_changed", emitSelection));
        listeners.push(circleRef.current.addListener("radius_changed", emitSelection));
      } else {
        circleRef.current.setCenter(center);
        circleRef.current.setRadius(radiusMeters);
      }

      emitSelection();
    };

    if (value) {
      createOrUpdateCircle(value.center, value.radiusMeters);
    }

    listeners.push(
      map.addListener("click", (event: any) => {
        if (!placingRef.current || !event.latLng) {
          return;
        }

        const center = { lat: event.latLng.lat(), lng: event.latLng.lng() };
        createOrUpdateCircle(center, radiusMilesRef.current * 1609.344);
        placingRef.current = false;
        setIsPlacing(false);
        map.setOptions({ draggableCursor: null });
      })
    );

    return () => {
      listeners.forEach((listener) => google.maps.event.removeListener(listener));
      mapRef.current = null;
    };
  }, [mapStatus]);

  function beginPlacing() {
    placingRef.current = true;
    setIsPlacing(true);
    mapRef.current?.setOptions({ draggableCursor: "crosshair" });
  }

  function clearArea() {
    circleRef.current?.setMap(null);
    circleRef.current = null;
    placingRef.current = false;
    setIsPlacing(false);
    setRadiusMiles(10);
    radiusMilesRef.current = 10;
    onChange(null);
  }

  function updateRadius(nextRadiusMiles: number) {
    setRadiusMiles(nextRadiusMiles);
    radiusMilesRef.current = nextRadiusMiles;
    circleRef.current?.setRadius(nextRadiusMiles * 1609.344);
  }

  if (mapStatus === "missing-key") {
    return (
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {helper ? <p className="mt-1 text-xs text-slate-500">{helper}</p> : null}
        <div className="mt-2 rounded-md border border-dashed border-amber-300 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">Google Maps API key needed</p>
          <p className="mt-1 text-sm leading-6 text-amber-900">
            Add `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in Vercel to enable the interactive map. Until then, describe the target calling area below.
          </p>
          <input
            className={inputClass}
            placeholder="Example: North Indianapolis, Carmel, and Fishers within 15 miles"
            value={fallbackValue}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-700">{label}</p>
          {helper ? <p className="mt-1 text-xs text-slate-500">{helper}</p> : null}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={beginPlacing} className="rounded-md bg-forest-700 px-3 py-2 text-sm font-semibold text-white hover:bg-forest-800">
            Set Bubble Area
          </button>
          <button type="button" onClick={clearArea} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
            Clear
          </button>
        </div>
      </div>
      <div className="mt-2 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
        {mapStatus === "loading" ? <div className="flex h-80 items-center justify-center text-sm text-slate-600">Loading Google Map...</div> : null}
        {mapStatus === "error" ? <div className="flex h-80 items-center justify-center p-6 text-center text-sm text-red-700">Google Maps could not load. Check the API key and Maps JavaScript API settings.</div> : null}
        <div ref={mapNodeRef} className={`h-80 w-full ${mapStatus === "ready" ? "block" : "hidden"}`} />
      </div>
      {isPlacing ? <p className="mt-2 text-sm font-medium text-forest-800">Click the map to place the center of the target calling bubble.</p> : null}
      <label className="mt-3 block rounded-md border border-slate-200 bg-white p-3">
        <span className="flex items-center justify-between gap-3 text-sm font-medium text-slate-700">
          Bubble radius
          <span className="font-semibold text-forest-800">{radiusMiles} mi</span>
        </span>
        <input
          className="mt-2 w-full accent-forest-700"
          type="range"
          min="1"
          max="75"
          step="1"
          value={radiusMiles}
          onChange={(event) => updateRadius(Number(event.target.value))}
        />
      </label>
      {value ? (
        <div className="mt-2 rounded-md bg-white px-3 py-2 text-sm text-slate-700">
          Selected area: {value.radiusMiles} mile radius around {value.center.lat}, {value.center.lng}. You can drag or resize the circle directly on the map.
        </div>
      ) : null}
    </div>
  );
}

function loadGoogleMapsScript(apiKey: string) {
  if (window.google?.maps) {
    return Promise.resolve(window.google);
  }

  if (window.__valleyGoogleMapsPromise) {
    return window.__valleyGoogleMapsPromise;
  }

  window.__valleyGoogleMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&loading=async`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = reject;
    document.head.appendChild(script);
  });

  return window.__valleyGoogleMapsPromise;
}
