// services/uploader-go/main.go
package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"strconv"

	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/cloudinary/cloudinary-go/v2/api/admin"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
)

func main() {
	cld, err := cloudinary.New() // reads CLOUDINARY_URL from env
	if err != nil {
		log.Fatal(err)
	}

	// Health check endpoint
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"ok","service":"uploader"}`))
	})

	http.HandleFunc("/upload", func(w http.ResponseWriter, r *http.Request) {
		ctx := context.Background()

		// Log request details
		log.Printf("Received upload request: %s %s", r.Method, r.URL.Path)
		log.Printf("Content-Type: %s", r.Header.Get("Content-Type"))

		// Parse multipart form with larger size limit
		if err := r.ParseMultipartForm(32 << 20); err != nil {
			log.Printf("Error parsing multipart form: %v", err)
			http.Error(w, "Failed to parse form: "+err.Error(), http.StatusBadRequest)
			return
		}

		// Get file from multipart form
		file, header, err := r.FormFile("file")
		if err != nil {
			log.Printf("Error getting file from form: %v", err)
			http.Error(w, "file required: "+err.Error(), http.StatusBadRequest)
			return
		}
		defer file.Close()

		// Log file details
		log.Printf("File received: name=%s, size=%d, header=%+v", header.Filename, header.Size, header.Header)

		publicID := r.FormValue("public_id")
		if publicID == "" {
			http.Error(w, "public_id required", http.StatusBadRequest)
			return
		}
		resourceType := r.FormValue("resource_type")
		if resourceType == "" {
			resourceType = "auto"
		}

		// Upload to Cloudinary
		up, err := cld.Upload.Upload(ctx, file, uploader.UploadParams{
			PublicID:     publicID,
			ResourceType: resourceType, // auto handles png/svg/pdf
		})
		if err != nil {
			log.Printf("Error uploading to Cloudinary: %v", err)
			http.Error(w, "Upload failed: "+err.Error(), http.StatusInternalServerError)
			return
		}
		log.Printf("Upload successful: %s", up.SecureURL)

		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"url":"` + up.SecureURL + `",
		 "public_id":"` + up.PublicID + `",
		  "format":"` + up.Format + `",
		   "bytes":"` + strconv.Itoa(up.Bytes) + `"}`))
	})

	http.HandleFunc("/exists", func(w http.ResponseWriter, r *http.Request) {
		ctx := context.Background()
		publicID := r.URL.Query().Get("public_id")
		if publicID == "" {
			http.Error(w, "public_id required", http.StatusBadRequest)
			return
		}
		log.Printf("Checking if asset exists: %s", publicID)

		// Use Admin API to search for the asset
		res, err := cld.Admin.Asset(ctx, admin.AssetParams{
			PublicID: publicID,
		})

		if err != nil || res.SecureURL == "" {
			log.Printf("Asset not found: %v", err)
			w.Header().Set("Content-Type", "application/json")
			w.Write([]byte(`{"exists":false}`))
			return
		}

		log.Printf("Asset found: %s", res.SecureURL)
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"exists":true,"url":"` + res.SecureURL + `"}`))
	})

	addr := ":" + getenv("PORT", "8080")
	log.Println("uploader listening on", addr)
	log.Fatal(http.ListenAndServe(addr, nil))
}

func getenv(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}
