import helpCartoonImg from "./theme/help-cartoon.svg";

/**
 * Local 2D cartoon "Get Help" image backed by ./theme/help-cartoon.svg
 * (modeled after Pin 4601201188548620672 with gentle idle lift animation).
 */
export default function HelpCartoonIcon({
  size = 48,
  width = undefined,
  height = undefined,
  className = "",
  ...props
}) {
  const iconWidth = width ?? size;
  const iconHeight = height ?? size;

  return (
    <img
      className={`help-cartoon-svg ${className}`.trim()}
      src={helpCartoonImg}
      width={iconWidth}
      height={iconHeight}
      alt=""
      aria-hidden="true"
      {...props}
    />
  );
}
