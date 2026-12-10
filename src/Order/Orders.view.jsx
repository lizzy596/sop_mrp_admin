import React, { useCallback, useEffect, useRef, useState } from "react";
import { createHU, getHardwareByMac, getOrder } from "./order.service";

const SCAN_COOLDOWN_MS = 2500;

function extractMacAddress(rawValue) {
  if (!rawValue) return "";

  let decoded = rawValue.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep original string if it isn't valid percent-encoded text
  }

  const match = decoded.trim().match(/([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})/);
  return match ? match[0].toUpperCase() : decoded.trim().toUpperCase();
}

function getApiErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (typeof data === "string" && data.trim()) {
    return data;
  }
  if (data && typeof data === "object" && data.message) {
    return data.message;
  }
  return err?.message || fallback;
}

export default function OrdersView() {
  // Active Order state
  const [orderIdInput, setOrderIdInput] = useState("");
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(false);

  // Unit form & scan state
  const [unitNumber, setUnitNumber] = useState(1);
  const [unitStatus, setUnitStatus] = useState("ACTIVE");
  const [manualQrInput, setManualQrInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Phone camera scanner state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState("");

  // Refs so camera callbacks always have fresh state/refs without re-initializing
  const scannerRef = useRef(null);
  const orderRef = useRef(null);
  const unitNumberRef = useRef(1);
  const unitStatusRef = useRef("ACTIVE");
  const submittingRef = useRef(false);
  const lastScanRef = useRef({ value: "", timestamp: 0 });

  // Session log & feedback
  const [createdUnits, setCreatedUnits] = useState([]);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    orderRef.current = order;
  }, [order]);

  useEffect(() => {
    unitNumberRef.current = unitNumber;
  }, [unitNumber]);

  useEffect(() => {
    unitStatusRef.current = unitStatus;
  }, [unitStatus]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        await instance.clear();
      } catch {
        // Ignore cleanup errors when unmounting/stopping
      }
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const processQrScan = useCallback(async (rawQrValue, { ignoreCooldown = false } = {}) => {
    const activeOrder = orderRef.current;
    if (!activeOrder) {
      setFeedback({ type: "error", message: "Load an order first before scanning hardware." });
      return;
    }

    const qrCodeValue = (rawQrValue || "").trim();
    if (!qrCodeValue) {
      setFeedback({ type: "error", message: "QR code value is empty." });
      return;
    }

    if (submittingRef.current) return;

    const now = Date.now();
    if (
      !ignoreCooldown &&
      lastScanRef.current.value === qrCodeValue &&
      now - lastScanRef.current.timestamp < SCAN_COOLDOWN_MS
    ) {
      return;
    }
    lastScanRef.current = { value: qrCodeValue, timestamp: now };

    const macAddress = extractMacAddress(qrCodeValue);
    submittingRef.current = true;
    setSubmitting(true);
    setFeedback(null);

    try {
      // 1. Look up hardware by MAC address
      const { data: hardware } = await getHardwareByMac(macAddress);

      // 2. Create HardwareUnit record
      const currentUnitNumber = Number(unitNumberRef.current) || 1;
      const payload = {
        qrCodeValue,
        orderId: activeOrder.orderId,
        fecId: activeOrder.fecId,
        hardwareId: hardware.hardwareId,
        hardwareType: hardware.hardwareType,
        unitNumber: currentUnitNumber,
        status: unitStatusRef.current,
      };

      const { data: createdUnit } = await createHU(payload);
      const resolvedMac = hardware.macAddress || macAddress;
      const unitId = createdUnit.id ?? createdUnit.hardwareUnitId;

      setCreatedUnits((prev) => [
        { ...createdUnit, id: unitId, macAddress: resolvedMac },
        ...prev,
      ]);
      setUnitNumber(currentUnitNumber + 1);
      setManualQrInput("");
      setFeedback({
        type: "success",
        message: `Added ${createdUnit.hardwareType} Unit #${createdUnit.unitNumber} (ID: ${unitId}, MAC: ${resolvedMac}).`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Error creating hardware unit."),
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, []);

  const startCamera = useCallback(
    async (preferredDeviceId) => {
      setCameraError("");
      setFeedback(null);

      if (!orderRef.current) {
        setFeedback({ type: "error", message: "Load an order before starting the phone camera." });
        return;
      }

      await stopCamera();

      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        setCameraActive(true);

        // Wait for #phone-qr-reader to render in the DOM
        await new Promise((resolve) => setTimeout(resolve, 60));

        const availableCameras = await Html5Qrcode.getCameras().catch(() => []);
        setCameras(availableCameras);

        let cameraConfig = { facingMode: "environment" };
        if (preferredDeviceId) {
          cameraConfig = preferredDeviceId;
        } else if (availableCameras.length > 0) {
          const backCam = availableCameras.find((c) =>
            /back|rear|environment/i.test(c.label)
          );
          const chosenId = backCam ? backCam.id : availableCameras[availableCameras.length - 1].id;
          setSelectedCameraId(chosenId);
          cameraConfig = chosenId;
        }

        const html5QrCode = new Html5Qrcode("phone-qr-reader");
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          cameraConfig,
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
              const size = Math.max(180, Math.min(280, Math.floor(minEdge * 0.72)));
              return { width: size, height: size };
            },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            processQrScan(decodedText);
          },
          () => {
            // Frame scan miss; keep scanning
          }
        );
      } catch (err) {
        await stopCamera();
        setCameraError(
          err?.message ||
            "Unable to access phone camera. Ensure you are on HTTPS/localhost and have granted camera permission."
        );
      }
    },
    [processQrScan, stopCamera]
  );

  async function handleLoadOrder(e) {
    e?.preventDefault();
    setFeedback(null);

    const parsedId = Number(orderIdInput);
    if (!parsedId || parsedId < 1) {
      setFeedback({ type: "error", message: "Please enter a valid Order ID." });
      return;
    }

    setLoadingOrder(true);
    try {
      const { data } = await getOrder(parsedId);

      setOrder(data);
      setUnitNumber(1);
      lastScanRef.current = { value: "", timestamp: 0 };
      setFeedback({
        type: "success",
        message: `Loaded Order #${data.orderId} (FEC #${data.fecId} — Vests: ${data.vestQty}, Blasters: ${data.blasterQty}).`,
      });
    } catch (err) {
      setOrder(null);
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Failed to load order."),
      });
    } finally {
      setLoadingOrder(false);
    }
  }

  function handleCameraSwitch(e) {
    const newId = e.target.value;
    setSelectedCameraId(newId);
    if (cameraActive) {
      startCamera(newId);
    }
  }

  function handleManualSubmit(e) {
    e.preventDefault();
    processQrScan(manualQrInput, { ignoreCooldown: true });
  }

  return (
    <div
      style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "1rem",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <h1 style={{ fontSize: "1.5rem", marginTop: 0 }}>Orders &amp; Camera QR Provisioning</h1>

      {/* 1. Load Order */}
      <section
        style={{
          border: "1px solid #d1d5db",
          borderRadius: 10,
          padding: "1rem",
          marginBottom: "1rem",
        }}
      >
        <h2 style={{ fontSize: "1.1rem", marginTop: 0, marginBottom: "0.75rem" }}>1. Active Order</h2>
        <form onSubmit={handleLoadOrder} style={{ display: "flex", gap: "0.5rem" }}>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            placeholder="Order ID (e.g. 1)"
            value={orderIdInput}
            onChange={(e) => setOrderIdInput(e.target.value)}
            style={{
              flex: 1,
              padding: "0.75rem",
              fontSize: "1rem",
              borderRadius: 8,
              border: "1px solid #9ca3af",
            }}
          />
          <button
            type="submit"
            disabled={loadingOrder}
            style={{
              padding: "0.75rem 1.1rem",
              fontSize: "1rem",
              fontWeight: 600,
              borderRadius: 8,
              border: "none",
              backgroundColor: "#111827",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            {loadingOrder ? "Loading..." : "Load"}
          </button>
        </form>

        {order && (
          <div
            style={{
              marginTop: "0.75rem",
              padding: "0.75rem",
              backgroundColor: "#f3f4f6",
              borderRadius: 8,
              fontSize: "0.95rem",
            }}
          >
            <strong>Order #{order.orderId}</strong> · FEC #{order.fecId} · Vests:{" "}
            <strong>{order.vestQty}</strong> · Blasters: <strong>{order.blasterQty}</strong>
          </div>
        )}
      </section>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          style={{
            padding: "0.85rem 1rem",
            borderRadius: 8,
            marginBottom: "1rem",
            fontSize: "0.95rem",
            backgroundColor: feedback.type === "error" ? "#fee2e2" : "#dcfce7",
            color: feedback.type === "error" ? "#991b1b" : "#166534",
            border: `1px solid ${feedback.type === "error" ? "#fca5a5" : "#86efac"}`,
          }}
        >
          {feedback.message}
        </div>
      )}

      {/* 2. Unit Defaults & Phone Camera */}
      <section
        style={{
          border: "1px solid #d1d5db",
          borderRadius: 10,
          padding: "1rem",
          marginBottom: "1rem",
        }}
      >
        <h2 style={{ fontSize: "1.1rem", marginTop: 0, marginBottom: "0.75rem" }}>
          2. Scan Hardware QR Code
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "0.75rem",
            marginBottom: "0.9rem",
          }}
        >
          <div>
            <label style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>
              Next Unit #
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={unitNumber}
              onChange={(e) => setUnitNumber(e.target.value)}
              disabled={!order || submitting}
              style={{
                width: "100%",
                padding: "0.65rem",
                fontSize: "1rem",
                borderRadius: 8,
                border: "1px solid #9ca3af",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>
              Unit Status
            </label>
            <select
              value={unitStatus}
              onChange={(e) => setUnitStatus(e.target.value)}
              disabled={!order || submitting}
              style={{
                width: "100%",
                padding: "0.65rem",
                fontSize: "1rem",
                borderRadius: 8,
                border: "1px solid #9ca3af",
                boxSizing: "border-box",
                backgroundColor: "#fff",
              }}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="REPAIR">REPAIR</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          {!cameraActive ? (
            <button
              type="button"
              onClick={() => startCamera(selectedCameraId || undefined)}
              disabled={!order || submitting}
              style={{
                flex: 1,
                minWidth: 200,
                padding: "0.85rem 1rem",
                fontSize: "1rem",
                fontWeight: 600,
                borderRadius: 8,
                border: "none",
                backgroundColor: order ? "#2563eb" : "#9ca3af",
                color: "#fff",
                cursor: order ? "pointer" : "not-allowed",
              }}
            >
              Start Phone Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              style={{
                flex: 1,
                minWidth: 200,
                padding: "0.85rem 1rem",
                fontSize: "1rem",
                fontWeight: 600,
                borderRadius: 8,
                border: "none",
                backgroundColor: "#dc2626",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Stop Camera
            </button>
          )}

          {cameras.length > 1 && (
            <select
              aria-label="Select camera"
              value={selectedCameraId}
              onChange={handleCameraSwitch}
              style={{
                padding: "0.75rem",
                fontSize: "0.95rem",
                borderRadius: 8,
                border: "1px solid #9ca3af",
                backgroundColor: "#fff",
              }}
            >
              {cameras.map((cam, idx) => (
                <option key={cam.id} value={cam.id}>
                  {cam.label || `Camera ${idx + 1}`}
                </option>
              ))}
            </select>
          )}
        </div>

        {submitting && (
          <p style={{ marginTop: "0.75rem", marginBottom: 0, fontWeight: 600, color: "#1d4ed8" }}>
            Saving scanned hardware unit...
          </p>
        )}

        {cameraError && (
          <p style={{ marginTop: "0.75rem", marginBottom: 0, color: "#b91c1c", fontSize: "0.9rem" }}>
            {cameraError}
          </p>
        )}

        {cameraActive && (
          <div style={{ marginTop: "1rem" }}>
            <div
              id="phone-qr-reader"
              style={{
                width: "100%",
                maxWidth: 420,
                margin: "0 auto",
                borderRadius: 10,
                overflow: "hidden",
              }}
            />
          </div>
        )}

        {/* Fallback manual entry if camera can't read a damaged QR code */}
        <form
          onSubmit={handleManualSubmit}
          style={{
            marginTop: "1rem",
            paddingTop: "0.9rem",
            borderTop: "1px solid #e5e7eb",
            display: "flex",
            gap: "0.5rem",
          }}
        >
          <input
            type="text"
            placeholder="Manual QR / MAC fallback (e.g. 02:1A:2B:3C:4D:5E)"
            value={manualQrInput}
            onChange={(e) => setManualQrInput(e.target.value)}
            disabled={!order || submitting}
            style={{
              flex: 1,
              padding: "0.65rem",
              fontSize: "0.95rem",
              borderRadius: 8,
              border: "1px solid #d1d5db",
            }}
          />
          <button
            type="submit"
            disabled={!order || submitting}
            style={{
              padding: "0.65rem 0.9rem",
              fontSize: "0.95rem",
              borderRadius: 8,
              border: "1px solid #9ca3af",
              backgroundColor: "#f9fafb",
              cursor: "pointer",
            }}
          >
            Add
          </button>
        </form>
      </section>

      {/* 3. Created Units */}
      <section
        style={{
          border: "1px solid #d1d5db",
          borderRadius: 10,
          padding: "1rem",
        }}
      >
        <h2 style={{ fontSize: "1.1rem", marginTop: 0, marginBottom: "0.75rem" }}>
          Created Units ({createdUnits.length})
        </h2>

        {createdUnits.length === 0 ? (
          <p style={{ color: "#6b7280", margin: 0 }}>No units created yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {createdUnits.map((u, idx) => (
              <div
                key={u.id ?? `${u.macAddress}-${u.unitNumber}-${idx}`}
                style={{
                  padding: "0.7rem 0.85rem",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  backgroundColor: "#fafafa",
                  fontSize: "0.92rem",
                }}
              >
                <div>
                  <strong>
                    {u.hardwareType} #{u.unitNumber}
                  </strong>{" "}
                  · Unit ID: <code>{u.id}</code> · <strong>{u.status}</strong>
                </div>
                <div style={{ color: "#4b5563", marginTop: 2, fontFamily: "monospace" }}>
                  MAC: {u.macAddress}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}