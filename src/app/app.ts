import { Component, computed, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type ServiceKey = 'accounts' | 'loans' | 'cards';
type Operation = 'create' | 'fetch' | 'update' | 'delete' | 'overview';

interface Service { key: ServiceKey; name: string; route: string; icon: string; color: string; description: string; }

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, OnDestroy {
  readonly services: Service[] = [
    { key: 'accounts', name: 'Accounts', route: 'accounts', icon: '⌂', color: 'violet', description: 'Customer accounts and profile details' },
    { key: 'loans', name: 'Loans', route: 'loans', icon: '↗', color: 'blue', description: 'Loan portfolios and payment balances' },
    { key: 'cards', name: 'Cards', route: 'cards', icon: '▣', color: 'orange', description: 'Card limits, usage and availability' },
  ];
  readonly operations: { id: Operation; label: string; method: string; note: string }[] = [
    { id: 'create', label: 'Create', method: 'POST', note: 'Create a new record' },
    { id: 'fetch', label: 'Fetch', method: 'GET', note: 'Find by mobile number' },
    { id: 'update', label: 'Update', method: 'PUT', note: 'Update existing details' },
    { id: 'delete', label: 'Delete', method: 'DELETE', note: 'Remove a record' },
    { id: 'overview', label: 'Customer overview', method: 'GET', note: 'Accounts, cards & loans' },
  ];

  activeService = signal<ServiceKey>('accounts');
  activeOperation = signal<Operation>('create');
  workspaceOpen = signal(false);
  isAuthenticated = signal(sessionStorage.getItem('easybank-authenticated') === 'true');
  loginUsername = '';
  loginPassword = '';
  loginError = signal('');
  mobileNumber = signal('4354437687');
  isLoading = signal(false);
  response = signal<any>(null);
  responseError = signal('');
  toast = signal('');
  apiStatus = signal<Record<ServiceKey, boolean>>({ accounts: false, loans: false, cards: false });
  totals = signal<Record<ServiceKey, number>>({ accounts: 0, loans: 0, cards: 0 });
  private healthTimer?: ReturnType<typeof setInterval>;
  private readonly gatewayBaseUrl = '/eazybank';
  private dashboardRefreshInProgress = false;
  form: Record<string, string | number> = this.defaultForm();

  private updateTotals(counts: Record<ServiceKey, number>) {
    this.totals.set(counts);
    localStorage.setItem('easybank-count-accounts', String(counts.accounts));
    localStorage.setItem('easybank-count-loans', String(counts.loans));
    localStorage.setItem('easybank-count-cards', String(counts.cards));
  }

  readonly service = computed(() => this.services.find(s => s.key === this.activeService())!);
  readonly operation = computed(() => this.operations.find(o => o.id === this.activeOperation())!);
  readonly endpoint = computed(() => {
    const key = this.activeService(); const op = this.activeOperation();
    const routes: Record<ServiceKey, Partial<Record<Operation, string>>> = {
      accounts: { create: '/api/create', fetch: '/api/fetch', update: '/api/update', delete: '/api/delete', overview: '/api/fetchCustomerDetails' },
      loans: { create: '/api/create', fetch: '/api/fetch', update: '/api/update', delete: '/api/delete' },
      cards: { create: '/api/create', fetch: '/api/fetch', update: '/api/update', delete: '/api/delete' },
    };
        return this.gatewayUrl(this.service(), routes[key][op] ?? '/api/fetch');
  });
  private gatewayUrl(service: Service, path: string) {
    return `${this.gatewayBaseUrl}/${service.route}${path}`;
  }
  readonly fields = computed(() => {
    const s = this.activeService(); const o = this.activeOperation();
    if (o === 'fetch' || o === 'delete' || o === 'overview' || (o === 'create' && s !== 'accounts')) return [];
    if (s === 'accounts') return o === 'create'
      ? [['name', 'Full name', 'text'], ['email', 'Email address', 'email'], ['mobileNumber', 'Mobile number', 'tel']]
      : [['name', 'Full name', 'text'], ['email', 'Email address', 'email'], ['mobileNumber', 'Mobile number', 'tel'], ['accountNumber', 'Account number', 'number'], ['accountType', 'Account type', 'select'], ['branchAddress', 'Branch address', 'text']];
    if (s === 'loans') return [['mobileNumber', 'Mobile number', 'tel'], ['loanNumber', 'Loan number', 'text'], ['loanType', 'Loan type', 'select'], ['totalLoan', 'Total loan', 'number'], ['amountPaid', 'Amount paid', 'number'], ['outstandingAmount', 'Outstanding amount', 'number']];
    return [['mobileNumber', 'Mobile number', 'tel'], ['cardNumber', 'Card number', 'text'], ['cardType', 'Card type', 'select'], ['totalLimit', 'Total limit', 'number'], ['amountUsed', 'Amount used', 'number'], ['availableAmount', 'Available amount', 'number']];
  });
  readonly creationSchema = computed(() => {
    const current = this.activeOperation();
    if (current === 'create') return this.fields();
    const service = this.activeService();
    if (service === 'accounts') return [['name', 'Full name', 'text'], ['email', 'Email address', 'email'], ['mobileNumber', 'Mobile number', 'tel']];
    return service === 'loans'
      ? [['mobileNumber', 'Mobile number', 'tel'], ['loanNumber', 'Loan number', 'text'], ['loanType', 'Loan type', 'select'], ['totalLoan', 'Total loan', 'number'], ['amountPaid', 'Amount paid', 'number'], ['outstandingAmount', 'Outstanding amount', 'number']]
      : [['mobileNumber', 'Mobile number', 'tel'], ['cardNumber', 'Card number', 'text'], ['cardType', 'Card type', 'select'], ['totalLimit', 'Total limit', 'number'], ['amountUsed', 'Amount used', 'number'], ['availableAmount', 'Available amount', 'number']];
  });

  ngOnInit() { if (this.isAuthenticated()) this.startDashboardRefresh(); }
  ngOnDestroy() { if (this.healthTimer) clearInterval(this.healthTimer); }
  login() {
    if (this.loginUsername.trim() !== 'admin' || this.loginPassword !== 'admin123') {
      this.loginError.set('Incorrect username or password.');
      return;
    }
    sessionStorage.setItem('easybank-authenticated', 'true');
    this.loginPassword = '';
    this.loginError.set('');
    this.isAuthenticated.set(true);
    this.startDashboardRefresh();
  }
  logout() {
    sessionStorage.removeItem('easybank-authenticated');
    if (this.healthTimer) clearInterval(this.healthTimer);
    this.healthTimer = undefined;
    this.workspaceOpen.set(false);
    this.isAuthenticated.set(false);
  }
  private startDashboardRefresh() {
    this.refreshDashboardData();
    if (!this.healthTimer) this.healthTimer = setInterval(() => this.refreshDashboardData(), 2000);
  }
  openService(key: ServiceKey) { this.activeService.set(key); this.activeOperation.set('create'); this.form = this.defaultForm(); this.workspaceOpen.set(true); this.response.set(null); }
  selectOperation(op: Operation) { this.activeOperation.set(op); this.response.set(null); this.responseError.set(''); this.form = this.defaultForm(); }
  backToDashboard() { this.workspaceOpen.set(false); }
  defaultForm(): Record<string, string | number> { return { name: 'Madan Reddy', email: 'tutor@eazybytes', mobileNumber: '4354437687', accountNumber: 1105557729, accountType: 'Savings', branchAddress: '123 Main Street, New York', loanNumber: '10071469799154', loanType: 'Vehicle Loan', totalLoan: 100000, amountPaid: 10000, outstandingAmount: 90000, cardNumber: '100107091026', cardType: 'Debit Card', totalLimit: 100000, amountUsed: 10000, availableAmount: 90000 }; }
  getValue(key: string) { return this.form[key] ?? ''; }
  setValue(key: string, value: string) { this.form[key] = ['accountNumber', 'totalLoan', 'amountPaid', 'outstandingAmount', 'totalLimit', 'amountUsed', 'availableAmount'].includes(key) ? Number(value) : value; }
  requestBody() {
    const obj: any = {}; this.fields().forEach(([key]) => obj[key] = this.form[key]);
    if (this.activeService() === 'accounts' && this.activeOperation() === 'update') {
      return { name: obj.name, email: obj.email, mobileNumber: obj.mobileNumber, accountsDto: { accountNumber: obj.accountNumber, accountType: obj.accountType, branchAddress: obj.branchAddress } };
    }
    return obj;
  }
  async sendRequest() {
    const op = this.activeOperation(); const method = this.operation().method; let url = this.endpoint();
    if (op === 'fetch' || op === 'delete' || op === 'overview' || (op === 'create' && this.activeService() !== 'accounts')) url += `?mobileNumber=${encodeURIComponent(this.mobileNumber())}`;
    this.isLoading.set(true); this.responseError.set(''); this.response.set(null);
    try {
      const options: RequestInit = { method, headers: { 'Content-Type': 'application/json', 'eazybank-correlation-id': crypto.randomUUID() } };
      if (method === 'PUT' || (method === 'POST' && this.activeService() === 'accounts')) options.body = JSON.stringify(this.requestBody());
      const res = await fetch(url, options); const text = await res.text(); let data: any;
      try { data = JSON.parse(text); } catch { data = text || { status: res.status, message: res.statusText }; }
      if (!res.ok) {
        if (typeof data === 'string' && (data.includes('Cannot POST') || data.includes('<!DOCTYPE html>'))) {
          throw new Error('Dev server proxy requires restart. Please stop and run "npm start" (or "ng serve") in terminal to enable backend proxying.');
        }
        throw new Error(typeof data === 'string' ? data : data.errorMessage || data.detail || data.message || data.title || `Request failed (${res.status})`);
      }
      this.response.set(data);
      const s = this.activeService();
      const currentTotals = { ...this.totals() };
      if (op === 'create') {
        currentTotals[s] = (currentTotals[s] ?? 0) + 1;
        this.updateTotals(currentTotals);
      } else if (op === 'delete') {
        currentTotals[s] = Math.max(0, (currentTotals[s] ?? 1) - 1);
        this.updateTotals(currentTotals);
      }
      this.showToast('Request completed successfully');
    } catch (error: any) { this.responseError.set(error.message || 'Unable to reach the service. Confirm the backend is running.'); }
    finally { this.isLoading.set(false); }
  }
  responseMessage(): string {
    const data = this.response();
    if (typeof data === 'string' && data.trim()) return data;
    if (data && typeof data === 'object') {
      const message = (data as Record<string, unknown>)['statusMsg'] ?? (data as Record<string, unknown>)['message'];
      if (typeof message === 'string' && message.trim()) return message;
    }
    const noun = this.service().name.slice(0, -1);
    const messages: Record<Operation, string> = {
      create: `${noun} created successfully.`,
      fetch: `${noun} details retrieved successfully.`,
      update: `${noun} updated successfully.`,
      delete: `${noun} deleted successfully.`,
      overview: 'Customer details retrieved successfully.',
    };
    return messages[this.activeOperation()];
  }
  responseEntries(): { label: string; value: string }[] {
    const data = this.response();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
    const entries: { label: string; value: string }[] = [];
    const addEntries = (record: Record<string, unknown>) => Object.entries(record).forEach(([key, value]) => {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) addEntries(value as Record<string, unknown>);
      else if (value !== undefined && value !== null) entries.push({ label: this.formatLabel(key), value: String(value) });
    });
    addEntries(data as Record<string, unknown>);
    return entries;
  }
  private formatLabel(key: string): string {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, letter => letter.toUpperCase());
  }
  private countFromResponse(data: unknown, service?: ServiceKey): number {
    if (typeof data === 'number') return data;
    if (typeof data === 'string') return Number(data.trim());
    if (data && typeof data === 'object') {
      const value = (data as Record<string, unknown>)['count']
        ?? (data as Record<string, unknown>)['total']
        ?? (data as Record<string, unknown>)['data']
        ?? (data as Record<string, unknown>)[service === 'accounts' ? 'totalAccounts' : service === 'loans' ? 'totalLoans' : 'totalCards'];
      return typeof value === 'number' ? value : Number(value);
    }
    return NaN;
  }
  async refreshDashboardData() {
    if (this.dashboardRefreshInProgress) return;
    this.dashboardRefreshInProgress = true;
    try {
      const results = await Promise.all(this.services.map(async service => {
        const buildInfoUrl = this.gatewayUrl(service, '/api/build-info');
        const countUrl = this.gatewayUrl(service, service.key === 'accounts' ? '/api/counts' : '/api/count');
        const fetchUrl = `${this.gatewayUrl(service, '/api/fetch')}?mobileNumber=${encodeURIComponent(this.mobileNumber())}`;

        let isHealthy = false;
        let count = 0;

        try {
          const healthRes = await fetch(buildInfoUrl, { signal: AbortSignal.timeout(3000) });
          isHealthy = healthRes.ok;
        } catch {
          isHealthy = false;
        }

        if (!isHealthy) {
          // API stopped -> Set count to 0
          return [service.key, 0, false] as const;
        }

        // API is working -> Fetch real count numbers from backend
        try {
          const countRes = await fetch(countUrl, { signal: AbortSignal.timeout(3000) });
          if (countRes.ok) {
            const data = await countRes.json().catch(() => countRes.text());
            const parsedCount = this.countFromResponse(data, service.key);
            if (Number.isFinite(parsedCount)) {
              count = parsedCount;
            }
          } else {
            // Fallback checking record fetches
            const fetchRes = await fetch(fetchUrl, { signal: AbortSignal.timeout(3000) });
            const text = await fetchRes.text();
            if (fetchRes.ok) count = 1;
            else if (text.includes('2 results were returned')) count = 2;
            else if (text.includes('3 results were returned')) count = 3;
            else count = 0;
          }
        } catch {
          count = 0;
        }

        return [service.key, count, true] as const;
      }));

      const newTotals: Record<ServiceKey, number> = {
        accounts: results.find(([k]) => k === 'accounts')?.[1] ?? 0,
        loans: results.find(([k]) => k === 'loans')?.[1] ?? 0,
        cards: results.find(([k]) => k === 'cards')?.[1] ?? 0,
      };

      const newStatus: Record<ServiceKey, boolean> = {
        accounts: results.find(([k]) => k === 'accounts')?.[2] ?? false,
        loans: results.find(([k]) => k === 'loans')?.[2] ?? false,
        cards: results.find(([k]) => k === 'cards')?.[2] ?? false,
      };

      this.updateTotals(newTotals);
      this.apiStatus.set(newStatus);
    } finally {
      this.dashboardRefreshInProgress = false;
    }
  }
  async checkApiHealth() {
    const checks = await Promise.all(this.services.map(async service => {
      try {
        const response = await fetch(this.gatewayUrl(service, '/api/build-info'), { signal: AbortSignal.timeout(4000) });
        return [service.key, response.ok] as const;
      } catch { return [service.key, false] as const; }
    }));
    this.apiStatus.set({ accounts: checks.find(([key]) => key === 'accounts')?.[1] ?? false, loans: checks.find(([key]) => key === 'loans')?.[1] ?? false, cards: checks.find(([key]) => key === 'cards')?.[1] ?? false });
  }
  showToast(message: string) { this.toast.set(message); setTimeout(() => this.toast.set(''), 2400); }
}
