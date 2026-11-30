package sv.routesv.app;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

/** Guarda un PDF en la caché de la app y abre el menú Compartir para guardarlo o enviarlo. */
@CapacitorPlugin(name = "PdfShare")
public class PdfSharePlugin extends Plugin {

    @PluginMethod
    public void share(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.isEmpty()) {
            call.reject("Falta el PDF");
            return;
        }
        String fileName = call.getString("fileName", "routesv.pdf").replaceAll("[^A-Za-z0-9._-]", "_");
        try {
            File dir = new File(getContext().getCacheDir(), "pdf");
            if (!dir.exists() && !dir.mkdirs()) {
                call.reject("No se pudo crear la carpeta del PDF");
                return;
            }
            File file = new File(dir, fileName);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(Base64.decode(data, Base64.DEFAULT));
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("application/pdf");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(send, "Guardar el PDF"));
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudo guardar el PDF", e);
        }
    }
}
