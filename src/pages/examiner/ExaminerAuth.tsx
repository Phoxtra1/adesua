import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useExaminer } from "@/lib/examinerStore";
import logo from "@/assets/adesua-logo.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShieldCheck,
  KeyRound,
  UserCheck,
  Building2,
  Lock,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";


export default function ExaminerAuth() {
  const navigate = useNavigate();
  const loginExaminer = useExaminer((s) => s.loginExaminer);
  const registerExaminer = useExaminer((s) => s.registerExaminer);
  const resetPinWithRecovery = useExaminer((s) => s.resetPinWithRecovery);
  const systemEnabled = useExaminer((s) => s.systemEnabled);
  const setSystemEnabled = useExaminer((s) => s.setSystemEnabled);

  // Tab State
  const [activeTab, setActiveTab] = useState<"login" | "register" | "recovery">("login");

  // Login Form
  const [loginId, setLoginId] = useState("AS-9001");
  const [loginPin, setLoginPin] = useState("123456");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register Form
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPin, setRegPin] = useState("");
  const [isSchoolOrg, setIsSchoolOrg] = useState(true);
  const [schoolName, setSchoolName] = useState("");
  const [regError, setRegError] = useState<string | null>(null);
  const [registeredCredentials, setRegisteredCredentials] = useState<{ id: string; recovery: string } | null>(null);

  // Recovery Form
  const [recId, setRecId] = useState("");
  const [recCode, setRecCode] = useState("");
  const [newPin, setNewPin] = useState("");
  const [recSuccess, setRecSuccess] = useState<string | null>(null);
  const [recError, setRecError] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = loginExaminer(loginId, loginPin);
    if (res.success) {
      navigate("/examiner/workspace");
    } else {
      setLoginError(res.error || "Login failed.");
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!regName.trim()) {
      setRegError("Please enter your full name.");
      return;
    }
    if (isSchoolOrg && !schoolName.trim()) {
      setRegError("Please enter your school or organization name.");
      return;
    }
    if (!/^\d{6}$/.test(regPin)) {
      setRegError("PIN must be exactly 6 numeric digits.");
      return;
    }

    const res = registerExaminer({
      name: regName.trim(),
      email: regEmail.trim() || undefined,
      pin: regPin,
      organizationName: isSchoolOrg ? schoolName.trim() : undefined,
      isSchoolSetup: isSchoolOrg,
    });

    if (res.success && res.user) {
      setRegisteredCredentials({
        id: res.user.examinerId,
        recovery: res.user.recoveryCode,
      });
    } else {
      setRegError(res.error || "Registration failed.");
    }
  };

  const handleResetPin = (e: React.FormEvent) => {
    e.preventDefault();
    setRecError(null);
    setRecSuccess(null);

    const res = resetPinWithRecovery(recId, recCode, newPin);
    if (res.success) {
      setRecSuccess("PIN reset successfully! You can now log in with your new PIN.");
      setLoginId(recId);
      setLoginPin(newPin);
    } else {
      setRecError(res.error || "PIN reset failed.");
    }
  };

  const quickDemoLogin = (id: string, pin: string) => {
    setLoginId(id);
    setLoginPin(pin);
    const res = loginExaminer(id, pin);
    if (res.success) {
      navigate("/examiner/workspace");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans antialiased">
      {/* Top Header */}
      <header className="w-full bg-white/80 backdrop-blur-md border-b border-slate-200 py-4 px-6 md:px-10 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/")}>
          <img
            src={logo}
            alt="Adesua logo"
            className="h-10 w-10 rounded-full object-cover shadow-sm border border-purple-300"
          />
          <div className="text-left">
            <span className="font-serif text-lg font-bold text-slate-900 block leading-tight">
              Adesua
            </span>
            <span className="block text-[11px] font-sans text-purple-700 tracking-wide lowercase">
              examiner system
            </span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/")}
          className="text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Adesua
        </Button>
      </header>

      {/* Main Authentication Container */}
      <main className="flex-1 flex items-center justify-center p-6 my-6">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="h-12 w-12 rounded-2xl bg-purple-100 text-[#5B3E96] flex items-center justify-center mx-auto shadow-xs">
              <KeyRound className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-slate-900">
              Examiner System Workspace
            </h2>
            <p className="text-xs text-slate-600">
              Independent Examiner ID & 6-digit PIN authentication.
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid grid-cols-3 bg-slate-100 p-1 rounded-2xl">
              <TabsTrigger value="login" className="rounded-xl text-xs font-bold">
                Sign In
              </TabsTrigger>
              <TabsTrigger value="register" className="rounded-xl text-xs font-bold">
                Register
              </TabsTrigger>
              <TabsTrigger value="recovery" className="rounded-xl text-xs font-bold">
                Reset PIN
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: LOGIN */}
            <TabsContent value="login" className="space-y-4 pt-4">
              <form onSubmit={handleLogin} className="space-y-4">
                {loginError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div className="space-y-1.5 text-left">
                  <Label className="text-xs font-bold text-slate-700">Examiner ID</Label>
                  <Input
                    placeholder="e.g. EX-9001"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    className="font-mono text-sm bg-slate-50 uppercase"
                    required
                  />
                  <p className="text-[10px] text-slate-500">Unique alphanumeric Examiner ID</p>
                </div>

                <div className="space-y-1.5 text-left">
                  <Label className="text-xs font-bold text-slate-700">6-Digit PIN</Label>
                  <Input
                    type="password"
                    maxLength={6}
                    placeholder="••••••"
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ""))}
                    className="font-mono text-sm bg-slate-50 text-center tracking-widest"
                    required
                  />
                </div>

                <Button type="submit" className="w-full bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-sm py-5 rounded-2xl shadow-md">
                  Enter Examiner Workspace <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>

              {/* Quick Persona Selector for Testing */}
              <div className="pt-4 border-t border-slate-100 text-left space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  ⚡ Quick Test Personas (Instant Access)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => quickDemoLogin("AS-9001X", "123456")}
                    className="p-2 rounded-xl border bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-left transition-all"
                  >
                    <span className="font-bold text-[11px] text-slate-900 block">Chief Examiner</span>
                    <span className="text-[10px] font-mono text-purple-700">AS-9001X (Dr. Appiah)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => quickDemoLogin("AS-9002M", "123456")}
                    className="p-2 rounded-xl border bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-left transition-all"
                  >
                    <span className="font-bold text-[11px] text-slate-900 block">Subject Examiner</span>
                    <span className="text-[10px] font-mono text-purple-700">AS-9002M (Math Teacher)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => quickDemoLogin("AS-9003S", "123456")}
                    className="p-2 rounded-xl border bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-left transition-all"
                  >
                    <span className="font-bold text-[11px] text-slate-900 block">Scanner Operator</span>
                    <span className="text-[10px] font-mono text-purple-700">AS-9003S (Phone Scanner)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => quickDemoLogin("AS-1000A", "999999")}
                    className="p-2 rounded-xl border bg-slate-50 hover:bg-amber-50 hover:border-amber-200 text-left transition-all"
                  >
                    <span className="font-bold text-[11px] text-slate-900 block">Platform Manager</span>
                    <span className="text-[10px] font-mono text-amber-800">AS-1000A (System Admin)</span>
                  </button>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: REGISTER */}
            <TabsContent value="register" className="space-y-4 pt-4">
              {registeredCredentials ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3 text-left">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span className="font-bold text-sm">Account Created Successfully!</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-emerald-200 font-mono text-xs space-y-1">
                    <div><strong>Examiner ID:</strong> {registeredCredentials.id}</div>
                    <div><strong>Recovery Code:</strong> {registeredCredentials.recovery}</div>
                  </div>
                  <p className="text-[11px] text-emerald-700">
                    Save your Recovery Code safely! You can now log into your workspace.
                  </p>
                  <Button
                    onClick={() => {
                      setLoginId(registeredCredentials.id);
                      setActiveTab("login");
                    }}
                    className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs py-2 rounded-xl"
                  >
                    Proceed to Login
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3 text-left">
                  {regError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{regError}</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">Full Name</Label>
                    <Input
                      placeholder="e.g. Mr. Samuel Darko"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="text-xs bg-slate-50"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">Email Address (Optional)</Label>
                    <Input
                      type="email"
                      placeholder="e.g. s.darko@school.edu.gh"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="text-xs bg-slate-50"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">Create 6-Digit PIN</Label>
                    <Input
                      type="password"
                      maxLength={6}
                      placeholder="••••••"
                      value={regPin}
                      onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ""))}
                      className="font-mono text-xs bg-slate-50 text-center tracking-widest"
                      required
                    />
                  </div>

                  <div className="pt-2 border-t space-y-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSchoolOrg}
                        onChange={(e) => setIsSchoolOrg(e.target.checked)}
                        className="rounded text-purple-600 focus:ring-purple-500"
                      />
                      <span>Registering a School / Examination Organization</span>
                    </label>

                    {isSchoolOrg && (
                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700">School / Organization Name</Label>
                        <Input
                          placeholder="e.g. Wesley Girls High School"
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          className="text-xs bg-slate-50"
                          required
                        />
                        <p className="text-[10px] text-slate-500">
                          Creating a school setup assigns you as Chief Examiner / Exam Chairman.
                        </p>
                      </div>
                    )}
                  </div>

                  <Button type="submit" className="w-full bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-4 rounded-xl mt-2">
                    Create Self-Service Examiner Account
                  </Button>
                </form>
              )}
            </TabsContent>

            {/* TAB 3: RECOVERY */}
            <TabsContent value="recovery" className="space-y-4 pt-4 text-left">
              <form onSubmit={handleResetPin} className="space-y-3">
                {recError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{recError}</span>
                  </div>
                )}
                {recSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{recSuccess}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Examiner ID</Label>
                  <Input
                    placeholder="e.g. EX-9001"
                    value={recId}
                    onChange={(e) => setRecId(e.target.value)}
                    className="font-mono text-xs bg-slate-50 uppercase"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Recovery Code</Label>
                  <Input
                    placeholder="e.g. REC-9001-XYZ"
                    value={recCode}
                    onChange={(e) => setRecCode(e.target.value)}
                    className="font-mono text-xs bg-slate-50 uppercase"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">New 6-Digit PIN</Label>
                  <Input
                    type="password"
                    maxLength={6}
                    placeholder="••••••"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                    className="font-mono text-xs bg-slate-50 text-center tracking-widest"
                    required
                  />
                </div>

                <Button type="submit" className="w-full bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-4 rounded-xl">
                  Reset PIN & Restore Access
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Native Adesua Security Operational Footer */}
      <footer className="border-t border-slate-200/70 bg-[#FAF6F0] py-5">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 md:px-10 text-xs text-slate-500">
          <p>© 2026 Adesua. Powered by Amineva Global. All rights reserved.</p>

          <div className="flex items-center gap-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-800 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Security • Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
