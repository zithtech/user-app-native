// import RNHTMLtoPDF from 'react-native-html-to-pdf';
import { Alert, PermissionsAndroid, Platform } from "react-native";
import { getInvoiceHTML } from './invoiceTemplate';
import { buildReceipt } from './receiptData';
import { RECEIPT_LOGO } from './receiptLogo';
import { sendInvoiceEmailApi } from "./sendInvoiceEmail";

interface SendInvoicePayload {
    recipient: string;
    filename: string;
    base64_data: string;
    invoiceId: string;
}

interface GeneratorProps {
    action: string;
    navigation: any;
    setIsLoading: (isLoading: boolean) => void;
    rideData?: object;
    localuser?: any;
}

const generateInvoicePDF = async (
    navigation: any,
    action: string,
    setIsLoading: (isLoading: boolean) => void,
    rideData: any,
    localuser?: any
) => {
    // Receipts only ever go to the customer's own address.
    const recipient = String(localuser?.email ?? '').trim();
    if (action === 'email' && !recipient) {
        Alert.alert('Add your email', 'We don’t have an email address for you yet. Add one in your profile, then try again.');
        return;
    }

    setIsLoading(true);
    let file;
    try {
        if (Platform.OS === 'android' && Platform.Version < 33) {
            await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
            );
        }
        const RNHTMLtoPDF = require("react-native-html-to-pdf");
        const receipt = buildReceipt(rideData, localuser);
        const options = {
            html: getInvoiceHTML(receipt, RECEIPT_LOGO),
            fileName: `Receipt_${receipt.receiptId.replace(/[^\w-]/g, '_')}`,
            base64: true
        };

        try {
            // 4. Generate PDF
            // Note: The method is usually generatePDF or convert, depending on the exact library wrapper
            file = await RNHTMLtoPDF.generatePDF(options);

            if (!file || (!file.filePath && !file.base64)) {
                throw new Error("PDF generation failed to return file data.");
            }

        } catch (error) {
            // console.error("RNHTMLtoPDF generation error:", error);
            Alert.alert("PDF Error", "Failed to generate the PDF file.");
            return;
        }

        if (action === 'email') {
            // --- ACTION: SEND VIA EMAIL ---
            if (!file.base64) {
                Alert.alert("Error", "Base64 data is missing, cannot email.");
                return;
            }

            const payload: SendInvoicePayload = {
                recipient,
                filename: `${options.fileName}.pdf`, // Use the configured file name
                base64_data: file.base64,
                invoiceId: receipt.receiptId,
            };

            try {
                // Send Base64 data to the backend API
                const message = await sendInvoiceEmailApi(payload);
                Alert.alert('Success', message);
            } catch (error) {
                Alert.alert('Email Failed', (error as Error).message);
            }

        }
        if (action === 'display') {

            if (file.base64) {
                // If you navigate with Base64, you don't need the file path.
                navigation.navigate("PDFViewerScreen", { base64: file.base64 });
            } else if (file.filePath) {
                // Fallback or secondary navigation method
                navigation.navigate("PDFViewerScreen", { filePath: file.filePath });
            } else {
                Alert.alert("Navigation Error", "Could not get file content for viewing.");
            }
        }
    }
    catch (error) {
        // console.error("Critical error in generateInvoicePDF:", error);
        Alert.alert("Couldn't create the receipt", "Please try again.");
    } finally {
        setIsLoading(false);
    }


};


export default generateInvoicePDF;