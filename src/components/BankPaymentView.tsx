import React, { useMemo, useState } from 'react';
import { Landmark, Smartphone, Globe, CheckCircle2, Plus, Trash2, ShieldCheck } from 'lucide-react';
import {
  SERVICE_FEES,
  type AppSettings,
  type AuthUser,
  type BankAccountItem,
  type PaymentConfig,
  type PaymentRecord,
  type PaymentServiceKey,
  type UserBalanceStatus,
} from '../types';

interface BankPaymentViewProps {
  user: AuthUser;
  settings: AppSettings;
  payments: PaymentRecord[];
  activeServices: PaymentServiceKey[];
  isAdmin: boolean;
  balanceStatus?: UserBalanceStatus;
  onSavePaymentConfig: (config: PaymentConfig) => Promise<void>;
  onSubmitPayment: (payload: {
    services: PaymentServiceKey[];
    amountEtb: number;
    method: string;
    accountUsed: string;
    referenceCode: string;
    senderAccount: string;
    country: string;
  }) => Promise<void>;
  onTogglePaymentStatus: (paymentId: string, status: 'active' | 'pending' | 'revoked') => Promise<void>;
  onUpdateUserWalletCredit?: (username: string, amountEtb: number) => Promise<void>;
}

export const BankPaymentView: React.FC<BankPaymentViewProps> = ({
  user,
  settings,
  payments,
  activeServices,
  isAdmin,
  balanceStatus,
  onSavePaymentConfig,
  onSubmitPayment,
  onTogglePaymentStatus,
  onUpdateUserWalletCredit,
}) => {
  const initialCfg = settings.paymentConfig;
  const [cfgDraft, setCfgDraft] = useState<PaymentConfig>(initialCfg);
  const [savingCfg, setSavingCfg] = useState(false);

  // New global bank account form state (Admin)
  const [newBankName, setNewBankName] = useState('');
  const [newHolder, setNewHolder] = useState('');
  const [newAccNum, setNewAccNum] = useState('');
  const [newIban, setNewIban] = useState('');
  const [newSwift, setNewSwift] = useState('');
  const [newCountry, setNewCountry] = useState('Ethiopia');
  const [newCurrency, setNewCurrency] = useState('ETB');
  const [newChannel, setNewChannel] = useState<BankAccountItem['channelType']>('local_bank');
  const [newInstructions, setNewInstructions] = useState('');

  // User Payment Submission Form
  const [selectedServices, setSelectedServices] = useState<PaymentServiceKey[]>(['assessment']);
  const [selectedChannel, setSelectedChannel] = useState<string>('TeleBirr');
  const [senderAccount, setSenderAccount] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [payerCountry, setPayerCountry] = useState('Ethiopia');
  const [submittingPay, setSubmittingPay] = useState(false);

  // Admin Wallet Balance Control State
  const [creditUsername, setCreditUsername] = useState('');
  const [creditAmount, setCreditAmount] = useState('200');
  const [updatingCredit, setUpdatingCredit] = useState(false);

  const totalDueEtb = useMemo(
    () => selectedServices.reduce((sum, key) => sum + SERVICE_FEES[key].amountEtb, 0),
    [selectedServices]
  );

  const toggleService = (key: PaymentServiceKey) => {
    setSelectedServices((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelectAllServices = () => {
    setSelectedServices(['assessment', 'med_exam', 'final_exam', 'roster', 'edit_access']);
  };

  const handleAddBankAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBankName.trim() || !newAccNum.trim()) return;
    const item: BankAccountItem = {
      id: `bank-${Date.now()}`,
      bankName: newBankName.trim(),
      accountHolder: newHolder.trim() || settings.schoolName,
      accountNumber: newAccNum.trim(),
      ibanOrRouting: newIban.trim(),
      swiftCode: newSwift.trim(),
      country: newCountry.trim() || 'Worldwide',
      currency: newCurrency.trim() || 'USD / ETB',
      channelType: newChannel,
      instructions: newInstructions.trim(),
    };
    const nextCfg: PaymentConfig = {
      ...cfgDraft,
      bankAccounts: [...cfgDraft.bankAccounts, item],
    };
    setCfgDraft(nextCfg);
    setNewBankName('');
    setNewHolder('');
    setNewAccNum('');
    setNewIban('');
    setNewSwift('');
    setNewInstructions('');
  };

  const handleRemoveBankAccount = (id: string) => {
    setCfgDraft((prev) => ({
      ...prev,
      bankAccounts: prev.bankAccounts.filter((b) => b.id !== id),
    }));
  };

  const handleSaveCfg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      await onSavePaymentConfig(cfgDraft);
    } finally {
      setSavingCfg(false);
    }
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0) return;
    setSubmittingPay(true);
    try {
      const matchedBank = settings.paymentConfig.bankAccounts.find(
        (b) => b.bankName === selectedChannel
      );
      const accountUsed =
        selectedChannel === 'TeleBirr'
          ? `${settings.paymentConfig.telebirrNumber} (${settings.paymentConfig.telebirrName})`
          : matchedBank
            ? `${matchedBank.bankName} · ${matchedBank.accountNumber}`
            : selectedChannel;

      await onSubmitPayment({
        services: selectedServices,
        amountEtb: totalDueEtb,
        method: selectedChannel,
        accountUsed,
        referenceCode: referenceCode.trim(),
        senderAccount: senderAccount.trim(),
        country: payerCountry,
      });
      setReferenceCode('');
    } finally {
      setSubmittingPay(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Zero-Balance Owner vs Mandatory Balance Gate Banner */}
      <div
        className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 text-xs ${
          isAdmin
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : balanceStatus?.hasRequiredBalance
              ? 'bg-sky-50 border-sky-200 text-sky-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}
      >
        <div className="space-y-0.5">
          <div className="font-bold text-sm">
            {isAdmin
              ? 'Abbaa Appilikeeshinii (Mitiku Mamo): Zero Balance (0 ETB) — Bilisaan Hunda Hojjeta'
              : balanceStatus?.hasRequiredBalance
                ? `Balance Kee Active Ta'eera (${balanceStatus.balanceEtb} ETB) — Tajaajilli Banameera`
                : 'Balance Barbaachisa (0 ETB) — Namni Biraan Balance Yoo Qabaate Malee Ayyama Hin Qabu'}
          </div>
          <div className="opacity-85">
            {isAdmin
              ? 'Winner Country biratti Abbaan Appilikeeshinii Mitiku Mamo kaffaltii tokko malee (0 ETB) guutummaa guutuutti hojjeta; namoonni biroon garuu balance qabaachuu qabu.'
              : 'Kaffaltii Bank Account ykn TeleBirr armaan gadiitti galchuun yookaan Bulchaa (Mitiku Mamo) irraa balance argachuun tajaajila bani.'}
          </div>
        </div>
        <div className="font-mono-nums font-bold px-3 py-1.5 rounded-lg bg-white/80 border border-current/20">
          {isAdmin ? 'OWNER: 0 ETB FREE' : `BALANCE: ${balanceStatus?.balanceEtb ?? 0} ETB`}
        </div>
      </div>

      {/* Service Fee Schedule Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Bank Account &amp; TeleBirr — Kaffaltii Tajaajilaa fi Akkaawuntii Addunyaa
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Fayyadamaan tokko Assessment (15 Birr), Med Exam (20 Birr), Final Exam (50 Birr), Roster (100 Birr), fi Edit Gochuu (200 Birr) fayyadamuuf dura TeleBirr ykn Bank Account irratti galchee active godha.
            </p>
          </div>
          <div className="text-xs font-semibold text-emerald-700">
            {isAdmin ? 'Mitiku Mamo (Owner): Zero Balance Full Access' : `Tajaajila Active: ${activeServices.length} / 5`}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {(Object.keys(SERVICE_FEES) as PaymentServiceKey[]).map((key) => {
            const fee = SERVICE_FEES[key];
            const active = isAdmin || activeServices.includes(key);
            return (
              <div
                key={key}
                className={`p-4 rounded-xl border ${
                  active ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="text-xs text-slate-500">{fee.labelEn}</div>
                <div className="font-display text-sm font-bold text-slate-900 mt-0.5">{fee.labelOm}</div>
                <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-2">
                  {fee.amountEtb} <span className="text-xs font-normal text-slate-500">ETB (Birr)</span>
                </div>
                <div className={`text-xs font-semibold mt-2 ${active ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {active ? 'Active (Banameera)' : 'Kaffaltiin Eegama'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Configured Receiving Accounts (TeleBirr + Global Banks) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-700" />
              <span>TeleBirr Account</span>
            </h3>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Lakk. TeleBirr:</span>
                <strong className="font-mono-nums text-slate-900">{settings.paymentConfig.telebirrNumber}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Maqaa Abbaa Akkaawuntii:</span>
                <strong className="text-slate-900">{settings.paymentConfig.telebirrName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Merchant ID:</span>
                <strong className="font-mono-nums text-slate-900">{settings.paymentConfig.telebirrMerchantId}</strong>
              </div>
            </div>

            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2 pt-2">
              <Globe className="w-4 h-4 text-sky-700" />
              <span>Worldwide &amp; Ethiopian Bank Accounts ({settings.paymentConfig.bankAccounts.length})</span>
            </h3>

            <div className="space-y-3">
              {settings.paymentConfig.bankAccounts.map((acc) => (
                <div key={acc.id} className="p-4 rounded-lg border border-slate-200 bg-white space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">{acc.bankName}</span>
                    <span className="text-slate-500">{acc.country} · {acc.currency}</span>
                  </div>
                  <div className="text-slate-600">Maqaa: <strong className="text-slate-900">{acc.accountHolder}</strong></div>
                  <div className="font-mono-nums text-slate-700">
                    Account: <strong>{acc.accountNumber}</strong>
                    {acc.ibanOrRouting ? ` · IBAN/Routing: ${acc.ibanOrRouting}` : ''}
                    {acc.swiftCode ? ` · SWIFT: ${acc.swiftCode}` : ''}
                  </div>
                  {acc.instructions && <div className="text-slate-500">{acc.instructions}</div>}
                </div>
              ))}
            </div>
          </div>

          {/* Admin Bank & TeleBirr Configuration Form */}
          {isAdmin && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <form onSubmit={handleSaveCfg} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>Qindaa&apos;ina TeleBirr &amp; Kaffaltii (Admin)</span>
                  </h3>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgDraft.requirePaymentForUsers}
                      onChange={(e) =>
                        setCfgDraft({ ...cfgDraft, requirePaymentForUsers: e.target.checked })
                      }
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>Fayyadamaan biraan haa kaffalu</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Lakk. TeleBirr</label>
                    <input
                      type="text"
                      value={cfgDraft.telebirrNumber}
                      onChange={(e) => setCfgDraft({ ...cfgDraft, telebirrNumber: e.target.value })}
                      className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Maqaa TeleBirr</label>
                    <input
                      type="text"
                      value={cfgDraft.telebirrName}
                      onChange={(e) => setCfgDraft({ ...cfgDraft, telebirrName: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Merchant ID</label>
                    <input
                      type="text"
                      value={cfgDraft.telebirrMerchantId}
                      onChange={(e) => setCfgDraft({ ...cfgDraft, telebirrMerchantId: e.target.value })}
                      className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-800">
                    Tarree Bank Accounts ({cfgDraft.bankAccounts.length})
                  </div>
                  {cfgDraft.bankAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 rounded-lg text-xs"
                    >
                      <span className="truncate">
                        <strong>{acc.bankName}</strong> · {acc.accountNumber} ({acc.country})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBankAccount(acc.id)}
                        className="text-red-600 hover:underline p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={savingCfg}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {savingCfg ? 'Olkaa\'aa jira...' : 'Akkaawuntii & TeleBirr Olkaa\'i'}
                </button>
              </form>

              {/* Add Worldwide Bank Account Form */}
              <form onSubmit={handleAddBankAccount} className="pt-4 border-t border-slate-200 space-y-3">
                <div className="text-xs font-semibold text-slate-900">
                  + Bank Account Addunyaa Haaraa Dabali (International / Local Bank Form)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newBankName}
                    onChange={(e) => setNewBankName(e.target.value)}
                    placeholder="Maqaa Baankii (CBE, Awash, Wise, PayPal, Visa...)"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    required
                  />
                  <input
                    type="text"
                    value={newHolder}
                    onChange={(e) => setNewHolder(e.target.value)}
                    placeholder="Maqaa Abbaa Akkaawuntii"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newAccNum}
                    onChange={(e) => setNewAccNum(e.target.value)}
                    placeholder="Account Number *"
                    className="px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                    required
                  />
                  <input
                    type="text"
                    value={newIban}
                    onChange={(e) => setNewIban(e.target.value)}
                    placeholder="IBAN / Routing Number"
                    className="px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newSwift}
                    onChange={(e) => setNewSwift(e.target.value)}
                    placeholder="SWIFT / BIC Code"
                    className="px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                  />
                  <select
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value as BankAccountItem['channelType'])}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="local_bank">Ethiopian Bank</option>
                    <option value="international_bank">International Bank (SWIFT / IBAN)</option>
                    <option value="global_wallet">Global Card / Wise / PayPal / Remittance</option>
                    <option value="telebirr">Mobile Money / TeleBirr</option>
                  </select>
                  <input
                    type="text"
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value)}
                    placeholder="Biyya (Ethiopia / Worldwide)"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newCurrency}
                    onChange={(e) => setNewCurrency(e.target.value)}
                    placeholder="Maallaqa (ETB / USD / EUR / GBP)"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  value={newInstructions}
                  onChange={(e) => setNewInstructions(e.target.value)}
                  placeholder="Qajeelfama kaffaltii / Payment Instructions"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Bank Account Dabali (Olkaa&apos;i cuqaasi)</span>
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right: User Deposit & Instant Activation Form + Payment Ledger */}
        <div className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handlePaySubmit}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-emerald-700" />
                  <span>Kaffaltii Bank Account &amp; TeleBirr Irratti Galchi</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tajaajila barbaaddu filadhu, erga galchitee appilikeeshiniin yeroodhuma sana active ta&apos;a.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSelectAllServices}
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Hunduma Filadhu (385 ETB)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(SERVICE_FEES) as PaymentServiceKey[]).map((key) => {
                const fee = SERVICE_FEES[key];
                const checked = selectedServices.includes(key);
                return (
                  <label
                    key={key}
                    className={`p-3 rounded-lg border flex items-center justify-between gap-2 text-xs cursor-pointer ${
                      checked ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleService(key)}
                        className="rounded border-slate-300 text-emerald-700"
                      />
                      <span className="font-medium text-slate-900">{fee.labelOm}</span>
                    </span>
                    <strong className="font-mono-nums text-emerald-800">{fee.amountEtb} ETB</strong>
                  </label>
                );
              })}
            </div>

            <div className="p-3 rounded-lg bg-slate-900 text-white flex items-center justify-between text-xs">
              <span>Ida&apos;ama Kaffaltii (Total Amount):</span>
              <strong className="font-mono-nums text-base text-emerald-300">{totalDueEtb} ETB</strong>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Karaa Kaffaltii Filadhu *
                </label>
                <select
                  value={selectedChannel}
                  onChange={(e) => setSelectedChannel(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="TeleBirr">
                    TeleBirr ({settings.paymentConfig.telebirrNumber})
                  </option>
                  {settings.paymentConfig.bankAccounts.map((acc) => (
                    <option key={acc.id} value={acc.bankName}>
                      {acc.bankName} ({acc.country} · {acc.currency})
                    </option>
                  ))}
                  <option value="International Visa / Mastercard / PayPal / Wise">
                    International Card / PayPal / Wise / Remittance
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Biyya (Country Worldwide)
                </label>
                <input
                  type="text"
                  value={payerCountry}
                  onChange={(e) => setPayerCountry(e.target.value)}
                  placeholder="Ethiopia / USA / UK / UAE..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lakk. Bilbila TeleBirr ykn Bank Account Kee *
                </label>
                <input
                  type="text"
                  value={senderAccount}
                  onChange={(e) => setSenderAccount(e.target.value)}
                  placeholder="09... ykn 1000..."
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Transaction Reference / Receipt ID *
                </label>
                <input
                  type="text"
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value)}
                  placeholder="Fkn: TB-994821 ykn FT26..."
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingPay || selectedServices.length === 0}
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submittingPay
                  ? 'Mirkaneeffamaa jira...'
                  : `Kaffaltii ${totalDueEtb} ETB Galchiitii Active Godhi`}
              </span>
            </button>
          </form>

          {/* Payment History Ledger */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Galmee Kaffaltii ({payments.length})
            </h3>
            {payments.length === 0 ? (
              <p className="text-xs text-slate-500">
                Kaffaltiin galmaa&apos;e ammaaf hin jiru ({user.username}).
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {payments.map((p) => (
                  <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {p.fullName} ({p.username}) · <span className="font-mono-nums">{p.amountEtb} ETB</span>
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {p.method} · Ref: <span className="font-mono-nums">{p.referenceCode}</span> · {p.services.join(', ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold ${
                          p.status === 'active'
                            ? 'text-emerald-700'
                            : p.status === 'revoked'
                              ? 'text-red-600'
                              : 'text-amber-600'
                        }`}
                      >
                        {p.status === 'active' ? 'Active' : p.status === 'revoked' ? 'Revoked' : 'Pending'}
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            void onTogglePaymentStatus(p.id, p.status === 'active' ? 'revoked' : 'active')
                          }
                          className="px-2 py-1 border border-slate-200 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {p.status === 'active' ? 'Cufi' : 'Active Godhi'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin User Balance Control (Zero Balance for Owner vs Required Balance for Others) */}
          {isAdmin && onUpdateUserWalletCredit && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  To&apos;annaa Balance Fayyadamtootaa (Admin Wallet Control)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Username barsiisaa, barataa ykn maatii galchuun balance ETB dabali ykn gara 0 tti deebisi.
                </p>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!creditUsername.trim()) return;
                  setUpdatingCredit(true);
                  try {
                    await onUpdateUserWalletCredit(
                      creditUsername.trim(),
                      Math.max(0, Number(creditAmount) || 0)
                    );
                    setCreditUsername('');
                  } finally {
                    setUpdatingCredit(false);
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs"
              >
                <input
                  type="text"
                  value={creditUsername}
                  onChange={(e) => setCreditUsername(e.target.value)}
                  placeholder="Username (fkn: stu01)"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                  required
                />
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                  placeholder="ETB (0 = Cufi)"
                  className="px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                  required
                />
                <button
                  type="submit"
                  disabled={updatingCredit}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg cursor-pointer"
                >
                  {updatingCredit ? 'Olkaa\'aa jira...' : 'Balance Murteessi'}
                </button>
              </form>

              {settings.walletCredits && Object.keys(settings.walletCredits).length > 0 && (
                <div className="divide-y divide-slate-100 text-xs pt-2 border-t border-slate-100">
                  {Object.entries(settings.walletCredits).map(([uname, amt]) => (
                    <div key={uname} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-mono-nums font-semibold text-slate-800">@{uname}</span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono-nums font-bold ${
                            amt > 0 ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {amt} ETB
                        </span>
                        <button
                          type="button"
                          onClick={() => void onUpdateUserWalletCredit(uname, 0)}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          Zero (0) Godhi
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
