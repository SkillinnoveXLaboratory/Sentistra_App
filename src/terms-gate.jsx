// First-launch "Terms and Privacy Policy" dialog. Shown until the user ticks the box and taps Continue once;
// the acceptance is saved on the device and the dialog never shows again (bump TERMS_KEY to ask again after big changes).
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  PRIVACY_EFFECTIVE, PRIVACY_LEAD, PRIVACY_SECTIONS,
  TERMS_EFFECTIVE, TERMS_LEAD, TERMS_SECTIONS,
} from "./legal";

const TERMS_KEY = "sentistra_terms_accepted_v1";

const DOCS = {
  terms: { title: "Terms of Use", icon: "document-text-outline", effective: TERMS_EFFECTIVE, lead: TERMS_LEAD, sections: TERMS_SECTIONS },
  privacy: { title: "Privacy Policy", icon: "shield-checkmark-outline", effective: PRIVACY_EFFECTIVE, lead: PRIVACY_LEAD, sections: PRIVACY_SECTIONS },
};

// Full text of the Terms of Use or Privacy Policy (also used from Profile).
export function LegalDocument({ kind }) {
  const doc = DOCS[kind];
  return (
    <View>
      <View style={styles.docIntro}>
        <View style={styles.docIcon}><Ionicons name={doc.icon} size={22} color="#6D28D9" /></View>
        <View style={styles.flex}>
          <Text style={styles.docTitle}>{doc.title}</Text>
          <Text style={styles.docEffective}>{doc.effective}</Text>
        </View>
      </View>
      <Text style={styles.docLead}>{doc.lead}</Text>
      {doc.sections.map(([title, body]) => (
        <View key={title} style={styles.docSection}>
          <Text style={styles.docSectionTitle}>{title}</Text>
          <Text style={styles.docSectionText}>{body}</Text>
        </View>
      ))}
    </View>
  );
}

export function TermsGate() {
  const [visible, setVisible] = useState(false);
  const [checked, setChecked] = useState(false);
  const [reading, setReading] = useState(null);   // null | "terms" | "privacy"

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(TERMS_KEY)
      .then((value) => { if (active && !value) setVisible(true); })
      .catch(() => { if (active) setVisible(true); });
    return () => { active = false; };
  }, []);

  const accept = () => {
    if (!checked) return;
    setVisible(false);
    AsyncStorage.setItem(TERMS_KEY, new Date().toISOString()).catch(() => {});
  };

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent={false} onRequestClose={() => { if (reading) setReading(null); }}>
      {reading ? (
        <View style={styles.reader}>
          <View style={styles.readerHeader}>
            <Pressable style={styles.backButton} onPress={() => setReading(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
              <Ionicons name="arrow-back" size={22} color="#111827" />
            </Pressable>
            <Text style={styles.readerTitle}>{DOCS[reading].title}</Text>
          </View>
          <ScrollView contentContainerStyle={styles.readerContent} showsVerticalScrollIndicator={false}>
            <LegalDocument kind={reading} />
          </ScrollView>
          <View style={styles.readerFooter}>
            <Pressable style={styles.primaryButton} onPress={() => setReading(null)} accessibilityRole="button">
              <Text style={styles.primaryButtonText}>Done</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.backdrop}>
          <View style={styles.card} accessibilityViewIsModal>
            <View style={styles.badge}><Ionicons name="shield-checkmark" size={26} color="#6D28D9" /></View>
            <Text style={styles.title}>Terms and Privacy Policy</Text>
            <Text style={styles.body}>
              Welcome to Sentistra. By tapping Continue, you agree to our{" "}
              <Text style={styles.link} onPress={() => setReading("terms")} accessibilityRole="link">Terms of Use</Text> and{" "}
              <Text style={styles.link} onPress={() => setReading("privacy")} accessibilityRole="link">Privacy Policy</Text>.
              {" "}We process your text and documents only to humanize them and check AI scores, and uploaded files are deleted automatically, normally within 24 hours.
            </Text>

            <View style={styles.docLinks}>
              <Pressable style={styles.docLink} onPress={() => setReading("terms")} accessibilityRole="button" accessibilityLabel="Read the Terms of Use">
                <Ionicons name="document-text-outline" size={18} color="#6D28D9" />
                <Text style={styles.docLinkText}>Terms of Use</Text>
                <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
              </Pressable>
              <View style={styles.docLinkDivider} />
              <Pressable style={styles.docLink} onPress={() => setReading("privacy")} accessibilityRole="button" accessibilityLabel="Read the Privacy Policy">
                <Ionicons name="shield-checkmark-outline" size={18} color="#6D28D9" />
                <Text style={styles.docLinkText}>Privacy Policy</Text>
                <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
              </Pressable>
            </View>

            <Pressable
              style={styles.checkRow}
              onPress={() => setChecked((value) => !value)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel="I have read and accept the Terms of Use and Privacy Policy"
            >
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
              </View>
              <Text style={styles.checkText}>I have read and accept the Terms of Use and Privacy Policy.</Text>
            </Pressable>

            <Pressable
              style={[styles.primaryButton, !checked && styles.primaryButtonDisabled]}
              disabled={!checked}
              onPress={accept}
              accessibilityRole="button"
              accessibilityState={{ disabled: !checked }}
            >
              <Text style={[styles.primaryButtonText, !checked && styles.primaryButtonTextDisabled]}>Continue</Text>
            </Pressable>
            <Text style={styles.footnote}>You can read both anytime in Profile › Privacy & Security.</Text>
          </View>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, paddingHorizontal: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(17, 24, 39, 0.6)" },
  card: {
    width: "100%", maxWidth: 420, paddingHorizontal: 22, paddingTop: 24, paddingBottom: 18, borderRadius: 22, backgroundColor: "#FFFFFF",
    shadowColor: "#000000", shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  },
  badge: { width: 52, height: 52, marginBottom: 14, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "#F5F3FF" },
  title: { color: "#111827", fontSize: 20, fontWeight: "700", letterSpacing: -0.3 },
  body: { marginTop: 10, color: "#4B5563", fontSize: 14, lineHeight: 21 },
  link: { color: "#6D28D9", fontWeight: "600", textDecorationLine: "underline" },
  docLinks: { marginTop: 16, borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 14, overflow: "hidden" },
  docLink: { minHeight: 48, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  docLinkText: { flex: 1, color: "#111827", fontSize: 14, fontWeight: "600" },
  docLinkDivider: { height: 1, backgroundColor: "#E5E7EB" },
  checkRow: { marginTop: 16, paddingVertical: 4, flexDirection: "row", alignItems: "center", gap: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: "#C4B5FD", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  checkboxChecked: { borderColor: "#6D28D9", backgroundColor: "#6D28D9" },
  checkText: { flex: 1, color: "#374151", fontSize: 13, lineHeight: 19 },
  primaryButton: { minHeight: 50, marginTop: 18, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#6D28D9" },
  primaryButtonDisabled: { backgroundColor: "#E5E7EB" },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700", letterSpacing: 0.2 },
  primaryButtonTextDisabled: { color: "#9CA3AF" },
  footnote: { marginTop: 12, color: "#9CA3AF", fontSize: 11, textAlign: "center" },
  reader: { flex: 1, backgroundColor: "#FFFFFF" },
  readerHeader: { minHeight: 58, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  backButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  readerTitle: { color: "#111827", fontSize: 18, fontWeight: "700" },
  readerContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24 },
  readerFooter: { paddingHorizontal: 20, paddingBottom: 20, borderTopWidth: 1, borderTopColor: "#F3F4F6" },
  docIntro: { paddingBottom: 16, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: "#EDE9FE" },
  docIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#F5F3FF" },
  docTitle: { color: "#111827", fontSize: 17, fontWeight: "800" },
  docEffective: { marginTop: 3, color: "#6B7280", fontSize: 12 },
  docLead: { marginTop: 16, color: "#6B7280", fontSize: 13, lineHeight: 20 },
  docSection: { marginTop: 20 },
  docSectionTitle: { color: "#111827", fontSize: 15, lineHeight: 21, fontWeight: "800" },
  docSectionText: { marginTop: 6, color: "#4B5563", fontSize: 13, lineHeight: 21 },
});
