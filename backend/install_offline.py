"""Install Python dependencies offline from vendor_packages folder"""
import os, sys, subprocess, pathlib
HERE = pathlib.Path(__file__).resolve().parent
VENDOR = HERE / "vendor_packages"

def main():
    if not VENDOR.exists():
        print(f"Error: {VENDOR} not found")
        sys.exit(1)
    wheels = list(VENDOR.glob("*.whl")) + list(VENDOR.glob("*.tar.gz"))
    if not wheels:
        print(f"No packages in {VENDOR}")
        sys.exit(1)
    print(f"Found {len(wheels)} packages")
    cmd = [sys.executable, "-m", "pip", "install", "--no-index", "--find-links", str(VENDOR)] + [str(w) for w in wheels]
    try:
        subprocess.run(cmd, check=True)
        print("✓ All packages installed!")
    except subprocess.CalledProcessError:
        sys.exit(1)

if __name__ == "__main__":
    main()
