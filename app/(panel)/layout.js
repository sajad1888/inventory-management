import Panel from "../panel";

// این چیدمان بین صفحه‌ها ثابت می‌ماند و داده‌ها دوباره بارگذاری نمی‌شوند
export default function PanelLayout({ children }) {
  return (<>
    <Panel />
    {children}
  </>);
}
