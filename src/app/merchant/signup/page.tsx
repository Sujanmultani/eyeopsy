"use client";

import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Stepper, StepItem } from "@/components/ui/Stepper";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toast } from "@/components/ui/Toast";
import { useMerchantSignupForm } from "./hooks/useMerchantSignupForm";
import { Step1BusinessInfo } from "./components/Step1BusinessInfo";
import { Step2AuthorizedPerson } from "./components/Step2AuthorizedPerson";
import { Step3Documents } from "./components/Step3Documents";
import { Step4EmailOtp } from "./components/Step4EmailOtp";
import { Step5Password } from "./components/Step5Password";
import { Step6ReviewConsent } from "./components/Step6ReviewConsent";
import { SignupSuccess } from "./components/SignupSuccess";

const STEPS_META: StepItem[] = [
  { id: 1, title: "Business Info" },
  { id: 2, title: "Authorized Person" },
  { id: 3, title: "Documents (KYC)" },
  { id: 4, title: "Verification" },
  { id: 5, title: "Security" },
  { id: 6, title: "Review & Submit" },
];

export default function MerchantSignupPage() {
  const {
    currentStep,
    submittedAppId,
    formData,
    setFormData,
    loading,
    error,
    setError,
    fieldErrors,
    otpSent,
    otpLoading,
    resendCountdown,
    attemptsLeft,
    devOtp,
    uploadingDocType,
    handleEmailChange,
    resetEmailVerification,
    handleSendEmailOtp,
    handleVerifyEmailOtp,
    handleFileUpload,
    handleRemoveDoc,
    handleFinalSubmit,
    nextStep,
    prevStep,
  } = useMerchantSignupForm();

  if (submittedAppId) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
        <PublicHeader />
        <SignupSuccess submittedAppId={submittedAppId} />
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PublicHeader />

      <main className="flex-1 py-10 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        <PageHeader
          align="center"
          eyebrow="RETAILER &amp; DISPENSARY ONBOARDING"
          title="Merchant Partner Registration"
          subtitle="Join 1,200+ verified optical practices across India. Unlock factory-direct dispensary wholesale pricing, automated 18% GST invoices, and trackable logistics."
        />

        {/* Stepper Progress Bar */}
        <div className="mb-8">
          <Stepper steps={STEPS_META} currentStep={currentStep} />
        </div>

        {error && (
          <div className="mb-6">
            <Toast type="danger" message={error} onClose={() => setError(null)} />
          </div>
        )}

        {/* Single Main Form Card */}
        <Card className="p-6 sm:p-10 space-y-8">
          {currentStep === 1 && (
            <Step1BusinessInfo
              formData={formData}
              setFormData={setFormData}
              fieldErrors={fieldErrors}
              handleEmailChange={handleEmailChange}
              resetEmailVerification={resetEmailVerification}
            />
          )}

          {currentStep === 2 && (
            <Step2AuthorizedPerson
              formData={formData}
              setFormData={setFormData}
              fieldErrors={fieldErrors}
            />
          )}

          {currentStep === 3 && (
            <Step3Documents
              formData={formData}
              uploadingDocType={uploadingDocType}
              handleFileUpload={handleFileUpload}
              handleRemoveDoc={handleRemoveDoc}
              fieldErrors={fieldErrors}
            />
          )}

          {currentStep === 4 && (
            <Step4EmailOtp
              formData={formData}
              setFormData={setFormData}
              otpSent={otpSent}
              otpLoading={otpLoading}
              resendCountdown={resendCountdown}
              attemptsLeft={attemptsLeft}
              devOtp={devOtp}
              handleEmailChange={handleEmailChange}
              resetEmailVerification={resetEmailVerification}
              handleSendEmailOtp={handleSendEmailOtp}
              handleVerifyEmailOtp={handleVerifyEmailOtp}
              fieldErrors={fieldErrors}
            />
          )}

          {currentStep === 5 && (
            <Step5Password
              formData={formData}
              setFormData={setFormData}
              fieldErrors={fieldErrors}
            />
          )}

          {currentStep === 6 && (
            <Step6ReviewConsent
              formData={formData}
              setFormData={setFormData}
            />
          )}

          {/* Action Bar (Sticky on Mobile, Standard on Desktop) */}
          <div className="sticky bottom-0 -mx-6 -mb-6 p-4 sm:p-0 sm:m-0 sm:static bg-white/95 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none border-t border-[#E4E8EF] sm:border-0 pt-6 flex items-center justify-between gap-4">
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={currentStep === 1 || loading}
              onClick={prevStep}
              className="min-w-[100px]"
            >
              ← Back
            </Button>

            {currentStep < 6 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                withArrow
                disabled={loading}
                onClick={nextStep}
              >
                Continue to Step {currentStep + 1}
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="lg"
                withArrow
                disabled={loading}
                isLoading={loading}
                onClick={handleFinalSubmit}
              >
                Submit Application
              </Button>
            )}
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}
