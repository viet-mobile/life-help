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
  inviteCodeLabel: "소개 코드 (초대 코드 · 필수)",
  inviteCodeHint: "기존 승인된 헬퍼 또는 운영진에게 받은 초대 코드가 있어야 등록할 수 있습니다.",
  inviteCodePlaceholder: "예: H-A1B2C3D4 또는 LH-XXXXXXXX",
  errInvalidInviteCode: "유효하지 않거나 비활성화된 소개 코드입니다. 코드를 가진 사람의 소개를 통해서만 헬퍼 등록이 가능합니다.",
  myInviteTitle: "내 헬퍼 소개 코드",
  myInviteDesc: "새로운 헬퍼를 소개할 때 이 코드나 링크를 공유하세요. 이 코드로만 새 헬퍼가 등록할 수 있습니다.",
  copyCode: "코드 복사",
  copyLink: "초대 링크 복사",
  copied: "복사됨",
  adminSectionTitle: "헬퍼 초대 코드 관리",
  adminSectionDesc: "헬퍼 등록은 승인된 헬퍼의 개인 코드 또는 여기서 발급한 활성 운영진 코드가 있어야만 가능합니다.",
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
  inviteCodeLabel: "Referral / Invite Code (Required)",
  inviteCodeHint: "Helper registration is only available through an invite code from an approved helper or staff.",
  inviteCodePlaceholder: "e.g. H-A1B2C3D4 or LH-XXXXXXXX",
  errInvalidInviteCode: "Invalid or inactive invite code. Helper registration is only possible with a valid code.",
  myInviteTitle: "Your Helper Invite Code",
  myInviteDesc: "Share this code or link when referring a new helper. New helpers can only register with a valid invite code.",
  copyCode: "Copy code",
  copyLink: "Copy invite link",
  copied: "Copied",
  adminSectionTitle: "Helper Invite Codes",
  adminSectionDesc: "Helper registration requires an approved helper's code or an active staff invite code issued here.",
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
