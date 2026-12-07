export interface InviteCopy {
  inviteCodeLabel: string;
  inviteCodeHint: string;
  inviteCodePlaceholder: string;
  errInvalidInviteCode: string;
  myInviteTitle: string;
  myInviteDesc: string;
  copyCode: string;
  copyLink: string;
  copied: string;
  adminSectionTitle: string;
  adminSectionDesc: string;
  adminCodeLabelPlaceholder: string;
  adminCustomCodePlaceholder: string;
  adminCreateBtn: string;
  adminActive: string;
  adminInactive: string;
  adminActivate: string;
  adminDeactivate: string;
  adminUsedCount: string;
  adminReferredBy: string;
  adminOwnInviteCode: string;
}

const KO: InviteCopy = {
  inviteCodeLabel: "소개 코드 (초대 코드 · 선택)",
  inviteCodeHint: "초대 코드가 없어도 등록 신청이 가능합니다. 기존 헬퍼나 운영진에게 받은 코드가 있다면 입력해 주세요.",
  inviteCodePlaceholder: "예: K7M9P2X (선택 사항)",
  errInvalidInviteCode: "유효하지 않거나 비활성화된 소개 코드입니다. 코드를 비워두거나 올바른 소개 코드를 입력해 주세요.",
  myInviteTitle: "내 헬퍼 소개 코드",
  myInviteDesc: "새로운 헬퍼를 소개할 때 이 코드나 링크를 공유하세요.",
  copyCode: "코드 복사",
  copyLink: "초대 링크 복사",
  copied: "복사됨",
  adminSectionTitle: "헬퍼 초대 코드 관리",
  adminSectionDesc: "승인된 헬퍼나 운영진이 발급한 초대 코드를 관리합니다. (초대 코드 없이도 일반 등록 신청은 가능합니다.)",
  adminCodeLabelPlaceholder: "메모/대상 (예: 서울 파트너 모집)",
  adminCustomCodePlaceholder: "직접 입력 (비우면 자동 생성)",
  adminCreateBtn: "초대 코드 발급",
  adminActive: "활성",
  adminInactive: "비활성",
  adminActivate: "활성화",
  adminDeactivate: "비활성화",
  adminUsedCount: "사용 {count}회",
  adminReferredBy: "소개 코드",
  adminOwnInviteCode: "보유 소개 코드",
};

const EN: InviteCopy = {
  inviteCodeLabel: "Referral / Invite Code (Optional)",
  inviteCodeHint: "You can apply without an invite code. Enter one if you received it from an approved helper or staff.",
  inviteCodePlaceholder: "e.g. K7M9P2X (optional)",
  errInvalidInviteCode: "Invalid or inactive invite code. Leave blank or enter a valid invite code.",
  myInviteTitle: "Your Helper Invite Code",
  myInviteDesc: "Share this code or link when referring a new helper.",
  copyCode: "Copy code",
  copyLink: "Copy invite link",
  copied: "Copied",
  adminSectionTitle: "Helper Invite Codes",
  adminSectionDesc: "Manage invite codes issued by staff or approved helpers. Applicants can also register without a code.",
  adminCodeLabelPlaceholder: "Label (e.g. Seoul Partners)",
  adminCustomCodePlaceholder: "Custom code (blank = auto)",
  adminCreateBtn: "Issue Invite Code",
  adminActive: "Active",
  adminInactive: "Inactive",
  adminActivate: "Activate",
  adminDeactivate: "Deactivate",
  adminUsedCount: "Used {count}x",
  adminReferredBy: "Referred by",
  adminOwnInviteCode: "Invite code",
};

export function getInviteCopy(locale: string): InviteCopy {
  return locale === "ko" ? KO : EN;
}
