export const useRouter = () => ({ replace() {}, push() {} });
export const useSearchParams = () => new URLSearchParams(location.search);
export const usePathname = () => location.hash;
