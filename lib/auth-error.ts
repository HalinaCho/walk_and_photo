export function translateAuthError(message: string): string {
  if (message.includes("Invalid login credentials")) {
    return "이메일 또는 비밀번호가 올바르지 않아요.";
  }
  if (message.includes("User already registered")) {
    return "이미 가입된 이메일이에요. 로그인해 주세요.";
  }
  if (message.includes("Password should be at least")) {
    return "비밀번호는 6자 이상이어야 해요.";
  }
  if (message.includes("Unable to validate email address") || message.includes("invalid")) {
    return "올바른 이메일 형식이 아니에요.";
  }
  if (message.includes("Email not confirmed")) {
    return "이메일 인증이 필요해요. 받은 메일함을 확인해 주세요.";
  }
  if (message.includes("For security purposes") || message.includes("rate limit")) {
    return "잠시 후 다시 시도해 주세요.";
  }
  if (message.includes("network") || message.includes("fetch")) {
    return "인터넷 연결을 확인하고 다시 시도해 주세요.";
  }
  return "문제가 발생했어요. 잠시 후 다시 시도해 주세요.";
}
