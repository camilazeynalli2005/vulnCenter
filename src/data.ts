export type Severity = 'Kritik' | 'Yüksək' | 'Orta' | 'Aşağı';
export type ReportStatus = 'Açıq' | 'Araşdırılır' | 'Həll edildi';
export type UserRole = 'admin' | 'user';

export interface Report {
  id: string;
  title: string;
  category: string;
  severity: Severity;
  status: ReportStatus;
  owner: string;
  initials: string;
  updated: string;
  description: string;
  asset?: string;
  cve?: string;
  cvss?: number | null;
  assigneeId?: string | null;
  dueDate?: string | null;
  evidence?: string;
  retestStatus?: string;
  teamId?: string | null;
  slaStatus?: string;
}

export interface ReportComment {
  id: number;
  body: string;
  created_at: string;
  author: string;
  initials: string;
}

export interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  reports?: number;
  teamId?: string | null;
  teamName?: string | null;
}

export interface Team {
  id: string;
  name: string;
  members?: number;
  reports?: number;
  visibility?: 'open' | 'closed';
  description?: string;
  ownerId?: string;
  ownerName?: string;
  myRole?: 'owner' | 'member' | null;
  myStatus?: 'active' | 'pending' | null;
}

export interface GroupMember {
  user_id: string;
  name: string;
  email: string;
  role_in_team: 'owner' | 'member';
  status: 'active' | 'pending';
  joined_at: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: UserRole;
  active: boolean;
  emailVerified?: boolean;
  mfaEnabled?: boolean;
  avatarUrl?: string | null;
}

export interface HubData {
  reports: Report[];
  priority: string[];
  checks: Record<string, boolean>;
  users: TeamUser[];
  teams: Team[];
  me?: SafeUser;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: UserRole;
  active: boolean;
  email_verified: boolean;
  mfa_enabled: boolean;
  avatar_url?: string | null;
  created_at: string;
  team_name?: string | null;
}

export interface ActivityStats {
  days: Array<{ label: string; count: number }>;
  current: number;
  previous: number;
  changePercent: number;
  mttrHours: number;
}

export const checklistGroups = [
  { id: 'account', title: 'Hesab və giriş', subtitle: 'Kimlik doğrulamasını gücləndirin', icon: 'lock', items: ['Hər hesabda unikal və güclü parol istifadə edin', 'Mümkün olan bütün yerlərdə MFA aktivləşdirin', 'İstifadə edilməyən hesab və sessiyaları bağlayın', 'Admin hüquqlarını yalnız ehtiyac olduqda verin'] },
  { id: 'email', title: 'E-poçt və phishing', subtitle: 'Şübhəli mesajları təhlükəsiz yoxlayın', icon: 'mail', items: ['Göndərənin domenini linkə klikləməzdən əvvəl yoxlayın', 'Gözlənilməyən əlavələri açmayın', 'Şübhəli giriş səhifələrində məlumat daxil etməyin', 'Phishing cəhdlərini SOC komandasına bildirin'] },
  { id: 'device', title: 'Cihaz təhlükəsizliyi', subtitle: 'İş stansiyalarını aktual saxlayın', icon: 'terminal', items: ['Əməliyyat sistemi və tətbiqləri yeniləyin', 'Ekran kilidini və disk şifrələməsini aktiv edin', 'Təsdiqlənməmiş proqramları quraşdırmayın', 'İtmiş və ya şübhəli cihazı dərhal bildirin'] },
  { id: 'data', title: 'Məlumat və paylaşım', subtitle: 'Məxfi məlumatın ifşasını azaldın', icon: 'shield', items: ['Açar və parolları açıq mətnlə paylaşmayın', 'Paylaşım icazələrini iş bitdikdən sonra daraldın', 'Həssas məlumatı ekran görüntüsünə əlavə etməyin', 'Yedəkləmə və bərpa qaydasını mütəmadi yoxlayın'] },
] as const;

export function emptyHubData(): HubData {
  return { reports: [], priority: [], checks: {}, users: [], teams: [] };
}

// Backend zəiflikləri rola görə artıq süzür; frontend yalnızca gələn siyahını göstərir.
export function scopeReports(data: HubData): Report[] {
  return data.reports;
}
